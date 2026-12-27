import Foundation
import MaxKit

/// How a failed Max ID route reads in the dashboard, alerts, Settings and connection status,
/// and whether signing in again fixes it. Display data only; the device store owns the state.
enum MacMaxIDConnectionIssue: Equatable {
    /// The sign-in ended: signed out at Max ID, its refresh token revoked, or never renewed.
    case signInEnded(auro: String)
    /// Renewal failed for now; it retries on the next check without asking the person.
    case renewalUnavailable(auro: String)
    /// This Mac has no saved verification for the auro.
    case trustUnavailable(auro: String)

    init?(_ error: Error, auro: String) {
        switch error {
        case MaxIDDeviceRouteError.signInRequired: self = .signInEnded(auro: auro)
        case MaxIDDeviceRouteError.renewalUnavailable: self = .renewalUnavailable(auro: auro)
        case MaxIDDeviceRouteError.trustUnavailable: self = .trustUnavailable(auro: auro)
        default: return nil
        }
    }

    /// The issue for this Mac's Max ID auro, if `error` is one.
    @MainActor
    static func current(_ error: Error) -> Self? {
        guard error is MaxIDDeviceRouteError else { return nil }
        return Self(error, auro: MacMaxIDDeviceStore.shared.load()?.hostname ?? String(localized: "your auro"))
    }

    var offersSignIn: Bool {
        if case .signInEnded = self { return true }
        return false
    }

    var title: String {
        switch self {
        case .signInEnded: String(localized: "Sign in to reconnect")
        case .renewalUnavailable: String(localized: "Can’t reach Max ID")
        case .trustUnavailable: String(localized: "Connection needs setup")
        }
    }

    var message: String {
        switch self {
        case let .signInEnded(auro):
            String(
                format: String(localized: "Your Max ID sign-in has ended. Sign in again to reconnect to %@."),
                auro)
        case let .renewalUnavailable(auro):
            String(
                format: String(localized: """
                Max can’t renew your Max ID sign-in right now. It keeps trying and reconnects to %@ \
                when Max ID is reachable.
                """),
                auro)
        case let .trustUnavailable(auro):
            String(
                format: String(localized: """
                This Mac’s saved connection to %@ is incomplete. Open Connection settings to set it up again.
                """),
                auro)
        }
    }

    /// Why a sign-in started from one of these surfaces did not finish, or nil when the person
    /// cancelled it.
    static func signInFailure(_ error: Error) -> String? {
        switch error {
        case MacMaxIDSignInError.cancelled, is CancellationError:
            nil
        case let MacMaxIDSignInAgainError.differentAccount(auro):
            String(
                format: String(localized: "Sign in with the Max ID account this Mac joined %@ with."),
                auro)
        default:
            String(localized: "Sign-in didn’t finish. Check your connection, then try again.")
        }
    }
}
