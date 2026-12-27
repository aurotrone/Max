import MaxKit

/// Max ID entry points appear only in builds that package the native transport
/// (`MAX_IROH_NATIVE=1`); other builds hide the feature entirely.
enum MacMaxIDFeature {
    static var isEnabled: Bool {
        MaxIDNodeNativeEndpoint.isPackaged
    }
}
