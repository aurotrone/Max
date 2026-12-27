// swift-tools-version: 6.3

import PackageDescription

let package = Package(
    name: "MaxMLXTTSProtocol",
    platforms: [
        .macOS(.v15),
    ],
    products: [
        .library(name: "MaxMLXTTSProtocol", targets: ["MaxMLXTTSProtocol"]),
    ],
    targets: [
        .target(name: "MaxMLXTTSProtocol"),
        .testTarget(
            name: "MaxMLXTTSProtocolTests",
            dependencies: ["MaxMLXTTSProtocol"]),
    ])
