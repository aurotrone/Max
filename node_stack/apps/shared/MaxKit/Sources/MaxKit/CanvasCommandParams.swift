import Foundation

public struct MaxCanvasNavigateParams: Codable, Sendable, Equatable {
    public var url: String

    public init(url: String) {
        self.url = url
    }
}

public struct MaxCanvasPlacement: Codable, Sendable, Equatable {
    public var x: Double?
    public var y: Double?
    public var width: Double?
    public var height: Double?
}

public struct MaxCanvasPresentParams: Codable, Sendable, Equatable {
    public var url: String?
    public var placement: MaxCanvasPlacement?

    public init(url: String? = nil, placement: MaxCanvasPlacement? = nil) {
        self.url = url
        self.placement = placement
    }
}
