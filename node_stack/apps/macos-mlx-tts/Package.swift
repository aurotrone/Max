// swift-tools-version: 6.3
// Isolated MLX TTS helper package. Keep this out of apps/macos/Package.swift so
// normal macOS app tests do not compile the full MLX audio stack.

import PackageDescription

let package = Package(
    name: "MaxMLXTTS",
    platforms: [
        .macOS(.v15),
    ],
    products: [
        .executable(name: "max-mlx-tts", targets: ["MaxMLXTTSHelper"]),
    ],
    dependencies: [
        // MLXAudioCore sets debug-only unsafeFlags, so SwiftPM needs the v0.2.1 tag's revision.
        .package(
            url: "https://github.com/Neywa-Labs/mlx-audio-swift",
            revision: "ff174ab2e961aa7516dedecf273be54c24b6426d"),
        .package(url: "https://github.com/ml-explore/mlx-swift.git", exact: "0.33.0"),
        .package(path: "../shared/MaxMLXTTSProtocol"),
    ],
    targets: [
        .target(
            name: "MaxMLXTTSRuntime",
            dependencies: [
                .product(name: "MLX", package: "mlx-swift"),
                .product(name: "MLXAudioCore", package: "mlx-audio-swift"),
                .product(name: "MLXAudioTTS", package: "mlx-audio-swift"),
                .product(name: "MaxMLXTTSProtocol", package: "MaxMLXTTSProtocol"),
            ],
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .executableTarget(
            name: "MaxMLXTTSHelper",
            dependencies: [
                "MaxMLXTTSRuntime",
                .product(name: "MaxMLXTTSProtocol", package: "MaxMLXTTSProtocol"),
            ],
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
        .testTarget(
            name: "MaxMLXTTSRuntimeTests",
            dependencies: [
                "MaxMLXTTSRuntime",
                .product(name: "MaxMLXTTSProtocol", package: "MaxMLXTTSProtocol"),
            ],
            swiftSettings: [
                .enableUpcomingFeature("StrictConcurrency"),
            ]),
    ])
