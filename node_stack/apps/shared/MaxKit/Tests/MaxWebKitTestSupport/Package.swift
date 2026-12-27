// swift-tools-version: 6.3

import PackageDescription

let package = Package(
    name: "MaxWebKitTestSupport",
    platforms: [.macOS(.v15)],
    products: [
        .library(name: "MaxWebKitTestSupport", targets: ["MaxWebKitTestSupport"]),
    ],
    targets: [
        .target(
            name: "MaxWebKitTestSupport",
            linkerSettings: [.linkedFramework("WebKit")]),
    ])
