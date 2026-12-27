import SwiftUI

#if os(iOS)

public struct MaxFloatingAction: ViewModifier {
    public enum Shape: Sendable {
        case capsule
        case circle
    }

    let shape: Shape
    let isProminent: Bool

    public func body(content: Content) -> some View {
        Group {
            if #available(iOS 26, *) {
                if self.isProminent {
                    content.buttonStyle(.glassProminent)
                        .tint(MaxChatTheme.prominentFill)
                        .foregroundStyle(MaxChatTheme.prominentForeground)
                } else {
                    content.buttonStyle(.glass)
                }
            } else {
                if self.isProminent {
                    content.buttonStyle(.borderedProminent)
                        .tint(MaxChatTheme.prominentFill)
                        .foregroundStyle(MaxChatTheme.prominentForeground)
                } else {
                    content.buttonStyle(.bordered)
                }
            }
        }
        .font(MaxChatTypography.body(size: 17, weight: .medium, relativeTo: .body))
        .controlSize(.large)
        .buttonBorderShape(self.shape == .circle ? .circle : .capsule)
    }
}

public struct MaxFloatingActionLabel: View {
    let title: LocalizedStringKey
    let systemImage: String

    public init(_ title: LocalizedStringKey, systemImage: String) {
        self.title = title
        self.systemImage = systemImage
    }

    public var body: some View {
        HStack(spacing: 7) {
            Image(systemName: self.systemImage)
                .font(.subheadline.weight(.semibold))
                .accessibilityHidden(true)
            Text(self.title)
        }
    }
}

public struct MaxFloatingActionSymbol: View {
    let systemName: String
    @ScaledMetric(relativeTo: .body) private var side: CGFloat = 21

    public init(systemName: String) {
        self.systemName = systemName
    }

    public var body: some View {
        Image(systemName: self.systemName)
            .font(.body.weight(.semibold))
            .frame(width: self.side, height: self.side)
    }
}

extension View {
    public func openAuroFloatingAction(
        _ shape: MaxFloatingAction.Shape = .capsule,
        prominent: Bool = false) -> some View
    {
        self.modifier(MaxFloatingAction(shape: shape, isProminent: prominent))
    }
}

#endif
