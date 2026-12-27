// swift-tools-version: 6.3

import Foundation
import PackageDescription

// Native transport is an explicit build opt-in; ordinary app builds need no XCFramework.
let nativeIrohEnabled = ProcessInfo.processInfo.environment["MAX_IROH_NATIVE"] == "1"
let nativePackages: [Package.Dependency] = nativeIrohEnabled
    ? [.package(path: "../../../crates/max-iroh-ffi")] : []
let nativeDependencies: [Target.Dependency] = nativeIrohEnabled
    ? [.product(
        name: "MaxIroh",
        package: "max-iroh-ffi",
        condition: .when(platforms: [.iOS, .macOS]))] : []
let nativeSettings: [SwiftSetting] = nativeIrohEnabled
    ? [.define("MAX_IROH_NATIVE", .when(platforms: [.iOS, .macOS]))] : []

let package = Package(
    name: "MaxKit",
    platforms: [
        .iOS(.v18),
        .macOS(.v15),
        .watchOS(.v11),
    ],
    products: [
        .library(name: "MaxProtocol", targets: ["MaxProtocol"]),
        .library(name: "MaxNativeState", targets: ["MaxNativeState"]),
        .library(name: "MaxKit", targets: ["MaxKit"]),
        .library(name: "MaxChatUI", targets: ["MaxChatUI"]),
    ],
    traits: [
        .trait(name: "Talk", description: "ElevenLabs cloud TTS / talk support"),
        .default(enabledTraits: ["Talk"]),
    ],
    dependencies: nativePackages + [
        .package(path: "Tests/MaxWebKitTestSupport"),
        .package(url: "https://github.com/max/ElevenLabsKit", exact: "0.1.3"),
        .package(url: "https://github.com/groue/GRDB.swift.git", exact: "7.12.0"),
        .package(url: "https://github.com/mgriebling/SwiftMath", exact: "1.7.3"),
        .package(url: "https://github.com/swiftlang/swift-markdown", exact: "0.9.0"),
    ],
    targets: [
        .target(
            name: "MaxProtocol",
            path: "Sources/MaxProtocol",
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ],
            plugins: ["GenerateGatewayProtocol"]),
        .plugin(
            name: "GenerateGatewayProtocol",
            capability: .buildTool()),
        .target(
            name: "MaxNativeState",
            path: "Sources/MaxNativeState",
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .target(
            name: "MaxKit",
            dependencies: nativeDependencies + [
                "MaxNativeState",
                "MaxProtocol",
                .product(
                    name: "ElevenLabsKit",
                    package: "ElevenLabsKit",
                    condition: .when(platforms: [.iOS, .macOS], traits: ["Talk"])),
            ],
            path: "Sources/MaxKit",
            resources: [
                .process("Resources"),
            ],
            swiftSettings: nativeSettings + [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .target(
            name: "MaxChatUI",
            dependencies: [
                "MaxKit",
                "MaxProtocol",
                .product(name: "GRDB", package: "GRDB.swift"),
                .product(name: "Markdown", package: "swift-markdown"),
                .product(name: "SwiftMath", package: "SwiftMath"),
            ],
            path: "Sources/MaxChatUI",
            resources: [
                .copy("Resources/Mermaid"),
                .process("Resources/ChatIcons.xcassets"),
            ],
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .testTarget(
            name: "MaxKitTests",
            dependencies: nativeDependencies + [
                .product(
                    name: "MaxWebKitTestSupport",
                    package: "MaxWebKitTestSupport",
                    condition: .when(platforms: [.macOS])),
                "MaxKit",
                "MaxChatUI",
                "MaxProtocol",
                .product(name: "GRDB", package: "GRDB.swift"),
            ],
            path: "Tests/MaxKitTests",
            resources: [.copy("Fixtures")],
            swiftSettings: nativeSettings + [
                .enableUpcomingFeature("StrictConcurrency"),
                .enableExperimentalFeature("SwiftTesting"),
            ]),
        .testTarget(
            name: "MaxNativeStateTests",
            dependencies: ["MaxNativeState"],
            path: "Tests/MaxNativeStateTests",
            resources: [.copy("Fixtures")],
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
                .enableExperimentalFeature("SwiftTesting"),
            ]),
    ])
