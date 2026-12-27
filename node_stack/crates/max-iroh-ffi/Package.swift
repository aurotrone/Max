// swift-tools-version: 6.3

import PackageDescription

/// Build scripts/build-apple.sh first. The binary is intentionally not checked in;
/// a missing artifact is a build prerequisite, never a transport fallback.
let package = Package(
    name: "MaxIroh",
    platforms: [.macOS(.v15), .iOS(.v18)],
    products: [
        .library(name: "MaxIroh", targets: ["MaxIroh"]),
    ],
    targets: [
        .binaryTarget(
            name: "MaxIrohFFI",
            path: "dist/apple/MaxIrohFFI.xcframework"),
        .target(
            name: "MaxIroh",
            dependencies: ["MaxIrohFFI"],
            path: "generated",
            exclude: ["ai", "MaxIrohFFI.h", "MaxIrohFFI.modulemap"],
            sources: ["MaxIroh.swift"],
            linkerSettings: [
                .linkedFramework("Security"),
                .linkedFramework("SystemConfiguration"),
                .linkedFramework("Network"),
                .linkedFramework("CoreWLAN", .when(platforms: [.macOS])),
            ]),
        .testTarget(
            name: "MaxIrohTests",
            dependencies: ["MaxIroh"],
            path: "swift-tests"),
    ])
