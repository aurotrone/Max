// swift-tools-version: 6.3
// Package manifest for the Max macOS companion (menu bar app + IPC library).

import PackageDescription

let package = Package(
    name: "Max",
    platforms: [
        .macOS("26.2"),
    ],
    products: [
        .library(name: "MaxIPC", targets: ["MaxIPC"]),
        .library(name: "MaxDiscovery", targets: ["MaxDiscovery"]),
        .executable(name: "Max", targets: ["Max"]),
        .executable(name: "max-mac", targets: ["MaxMacCLI"]),
    ],
    dependencies: [
        .package(url: "https://github.com/sindresorhus/KeyboardShortcuts", exact: "3.1.0"),
        .package(url: "https://github.com/swiftlang/swift-subprocess.git", from: "1.0.0"),
        .package(url: "https://github.com/apple/swift-log.git", from: "1.15.1"),
        .package(url: "https://github.com/sparkle-project/Sparkle", exact: "2.10.1"),
        .package(url: "https://github.com/max/Peekaboo.git", exact: "4.9.6"),
        .package(url: "https://github.com/pointfreeco/swift-concurrency-extras", from: "1.4.1"),
        .package(path: "../shared/MaxKit"),
        .package(path: "../shared/MaxMLXTTSProtocol"),
        .package(path: "../shared/MaxKit/Tests/MaxWebKitTestSupport"),
        .package(path: "../swabble"),
    ],
    targets: [
        .target(
            name: "MaxCameraPTZNative",
            path: "Sources/MaxCameraPTZNative",
            publicHeadersPath: "include",
            linkerSettings: [
                .linkedFramework("CoreFoundation"),
                .linkedFramework("IOKit"),
            ]),
        .target(
            name: "MaxIPC",
            dependencies: [.product(name: "MaxNativeState", package: "MaxKit")],
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .target(
            name: "MaxDiscovery",
            dependencies: [
                .product(name: "MaxKit", package: "MaxKit"),
                .product(name: "Subprocess", package: "swift-subprocess"),
            ],
            path: "Sources/MaxDiscovery",
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .executableTarget(
            name: "Max",
            dependencies: [
                "MaxIPC",
                "MaxDiscovery",
                "MaxCameraPTZNative",
                .product(name: "MaxNativeState", package: "MaxKit"),
                .product(name: "MaxKit", package: "MaxKit"),
                .product(name: "MaxChatUI", package: "MaxKit"),
                .product(name: "MaxMLXTTSProtocol", package: "MaxMLXTTSProtocol"),
                .product(name: "MaxProtocol", package: "MaxKit"),
                .product(name: "SwabbleKit", package: "swabble"),
                .product(name: "Subprocess", package: "swift-subprocess"),
                .product(name: "Logging", package: "swift-log"),
                .product(name: "Sparkle", package: "Sparkle"),
                .product(name: "PeekabooBridge", package: "Peekaboo"),
                .product(name: "PeekabooAutomationKit", package: "Peekaboo"),
                .product(name: "ConcurrencyExtras", package: "swift-concurrency-extras"),
                .product(name: "KeyboardShortcuts", package: "KeyboardShortcuts"),
            ],
            exclude: [
                "Resources/Info.plist",
                "Resources/Localizable.xcstrings",
            ],
            resources: [
                .copy("Resources/Max.icns"),
                .copy("Resources/NativeSessionCatalogs.json"),
                .copy("Resources/AppIcons"),
                .copy("Resources/DeviceModels"),
                .copy("Resources/ProviderIcons"),
            ],
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .executableTarget(
            name: "MaxMacCLI",
            dependencies: [
                "MaxIPC",
                "MaxDiscovery",
                .product(name: "MaxNativeState", package: "MaxKit"),
                .product(name: "MaxKit", package: "MaxKit"),
                .product(name: "MaxProtocol", package: "MaxKit"),
            ],
            path: "Sources/MaxMacCLI",
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .testTarget(
            name: "MaxIPCTests",
            dependencies: [
                "MaxIPC",
                .product(name: "MaxNativeState", package: "MaxKit"),
                "Max",
                "MaxMacCLI",
                "MaxDiscovery",
                .product(name: "MaxWebKitTestSupport", package: "MaxWebKitTestSupport"),
                .product(name: "MaxChatUI", package: "MaxKit"),
                .product(name: "MaxKit", package: "MaxKit"),
                .product(name: "MaxMLXTTSProtocol", package: "MaxMLXTTSProtocol"),
                .product(name: "MaxProtocol", package: "MaxKit"),
                .product(name: "SwabbleKit", package: "swabble"),
            ],
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
                .enableExperimentalFeature("SwiftTesting"),
            ]),
    ])
