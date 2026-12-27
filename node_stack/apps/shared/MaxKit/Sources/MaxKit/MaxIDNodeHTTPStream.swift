import Foundation

public actor MaxIDNodeHTTPStream {
    private let tunnel: MaxIDNodeTunnel
    private let reader: MaxIDNodeFrameReader
    private let stream: any MaxIDNodeStream
    private var head: Task<MaxIDNodeTunnelCodec.ResponseHead, Error>?
    private var writer: Task<Void, Error>?
    private var finishedBody = false
    private var canceled = false

    private init(tunnel: MaxIDNodeTunnel, stream: any MaxIDNodeStream) {
        self.tunnel = tunnel
        self.stream = stream
        self.reader = MaxIDNodeFrameReader(stream: stream)
    }

    public static func open(
        tunnel: MaxIDNodeTunnel, method: String, path: String, headers: [[String]] = []) async throws
        -> MaxIDNodeHTTPStream
    {
        let bytes = try MaxIDNodeTunnelCodec.requestHead(path: path, headers: headers, method: method)
        let stream = try await tunnel.openStream()
        do {
            try await openAuroIDNodeDeadline(.seconds(10), clock: .init()) { try await stream.write(bytes) }
            return MaxIDNodeHTTPStream(tunnel: tunnel, stream: stream)
        } catch {
            await stream.reset(code: 4)
            await stream.stop(code: 4)
            throw error
        }
    }

    public func writeBody(_ bytes: Data) async throws {
        guard !self.canceled, !self.finishedBody else { throw MaxIDNodeTransportError.closed }
        let frame = try MaxIDNodeTunnelCodec.frame(bytes, limit: MaxIDNodeTunnelProtocol.maximumHTTPDataBytes)
        let previous = self.writer
        let stream = self.stream
        let task = Task {
            if let previous { try await previous.value }
            try Task.checkCancellation()
            try await openAuroIDNodeDeadline(.seconds(120), clock: .init()) { try await stream.write(frame) }
        }
        self.writer = task
        do {
            try await withTaskCancellationHandler { try await task.value } onCancel: { task.cancel() }
        } catch {
            await self.cancel()
            throw error
        }
    }

    public func finishBody() async throws {
        guard !self.canceled, !self.finishedBody else { throw MaxIDNodeTransportError.closed }
        self.finishedBody = true
        do {
            if let writer = self.writer { try await writer.value }
            try Task.checkCancellation()
            try await self.stream.finish()
        } catch {
            await self.cancel()
            throw error
        }
    }

    public func responseHead() async throws -> MaxIDNodeTunnelCodec.ResponseHead {
        guard !self.canceled else { throw MaxIDNodeTransportError.closed }
        if let head = self.head { return try await self.waitForHead(head) }
        let reader = self.reader
        let tunnel = self.tunnel
        let task = Task {
            try await openAuroIDNodeDeadline(.seconds(120), clock: .init()) {
                guard let bytes = try await reader.next(limit: MaxIDNodeTunnelProtocol.maximumHeadBytes) else {
                    throw MaxIDNodeTransportError.truncatedFrame
                }
                let response = try MaxIDNodeTunnelCodec.responseHead(bytes)
                guard response.status != 101 else { throw MaxIDNodeTransportError.invalidHead }
                await tunnel.received()
                return response
            }
        }
        self.head = task
        return try await self.waitForHead(task)
    }

    private func waitForHead(
        _ task: Task<MaxIDNodeTunnelCodec.ResponseHead, Error>) async throws
        -> MaxIDNodeTunnelCodec.ResponseHead
    {
        do {
            return try await withTaskCancellationHandler {
                try Task.checkCancellation()
                return try await task.value
            } onCancel: {
                task.cancel()
                Task { await self.cancel() }
            }
        } catch {
            await self.cancel()
            throw error
        }
    }

    public func nextBody() async throws -> Data? {
        _ = try await self.responseHead()
        let reader = self.reader
        do {
            let bytes = try await openAuroIDNodeDeadline(.seconds(120), clock: .init()) {
                try await reader.next(limit: MaxIDNodeTunnelProtocol.maximumHTTPDataBytes)
            }
            if bytes != nil { await self.tunnel.received() }
            return bytes
        } catch {
            await self.cancel()
            throw error
        }
    }

    public func cancel() async {
        guard !self.canceled else { return }
        self.canceled = true
        self.head?.cancel()
        self.writer?.cancel()
        await self.stream.reset(code: 4)
        await self.stream.stop(code: 4)
    }
}
