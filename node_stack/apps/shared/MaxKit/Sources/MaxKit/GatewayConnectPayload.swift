import Foundation
import MaxProtocol

enum GatewayConnectPayload {
    static func makeClient(
        options: GatewayConnectOptions,
        displayName: String,
        platform: String) -> [String: MaxProtocol.AnyCodable]
    {
        var client: [String: MaxProtocol.AnyCodable] = [
            "id": MaxProtocol.AnyCodable(options.clientId),
            "displayName": MaxProtocol.AnyCodable(displayName),
            "version": MaxProtocol.AnyCodable(
                Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "dev"),
            "platform": MaxProtocol.AnyCodable(platform),
            "mode": MaxProtocol.AnyCodable(options.clientMode),
            "instanceId": MaxProtocol.AnyCodable(InstanceIdentity.instanceId),
            "deviceFamily": MaxProtocol.AnyCodable(InstanceIdentity.deviceFamily),
        ]
        if let model = InstanceIdentity.modelIdentifier {
            client["modelIdentifier"] = MaxProtocol.AnyCodable(model)
        }
        return client
    }
}
