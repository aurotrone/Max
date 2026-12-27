import Foundation
import MaxKit
import Testing
@testable import Max

/// How an ended or interrupted Max ID sign-in reads, and when it offers Sign In.
struct MaxIDConnectionIssueTests {
    private static let auro = "carol.example.test"
    private static let now: Int64 = 1_800_000_000

    @Test func `route errors read as plain language and only an ended sign in offers sign in`() {
        let ended = MacMaxIDConnectionIssue(MaxIDDeviceRouteError.signInRequired, auro: Self.auro)
        #expect(ended == .signInEnded(auro: Self.auro))
        #expect(ended?.offersSignIn == true)
        #expect(ended?.message == "Your Max ID sign-in has ended. Sign in again to reconnect to \(Self.auro).")

        let outage = MacMaxIDConnectionIssue(MaxIDDeviceRouteError.renewalUnavailable, auro: Self.auro)
        #expect(outage?.offersSignIn == false)
        #expect(outage?.message.contains("Sign in again") == false)
        #expect(outage?.message.contains("keeps trying") == true)

        let trust = MacMaxIDConnectionIssue(MaxIDDeviceRouteError.trustUnavailable, auro: Self.auro)
        #expect(trust?.offersSignIn == false)
        #expect(trust?.message.contains(Self.auro) == true)

        #expect(MacMaxIDConnectionIssue(URLError(.timedOut), auro: Self.auro) == nil)
        for error in [MaxIDDeviceRouteError.signInRequired, .renewalUnavailable, .trustUnavailable] {
            // Regression: these rendered as "MaxKit.MaxIDDeviceRouteError error 0".
            #expect(!error.localizedDescription.contains("MaxIDDeviceRouteError"))
        }
    }

    @Test func `dashboard failure offers sign in instead of reload only when the sign in ended`() {
        let ended = DashboardManager.failureCopy(
            error: MaxIDDeviceRouteError.signInRequired, joinedAuro: true,
            issue: .signInEnded(auro: Self.auro))
        #expect(ended.offersSignIn)
        #expect(ended.title == "Sign in to reconnect")

        let outage = DashboardManager.failureCopy(
            error: MaxIDDeviceRouteError.renewalUnavailable, joinedAuro: true,
            issue: .renewalUnavailable(auro: Self.auro))
        #expect(!outage.offersSignIn)
        #expect(outage.detail?.contains("Reload") == true)

        let other = DashboardManager.failureCopy(error: URLError(.timedOut), joinedAuro: true)
        #expect(!other.offersSignIn)

        let page = DashboardFailurePage.html(
            title: ended.title, message: ended.message, detail: ended.detail, url: nil,
            primaryButton: DashboardFailurePage.openAuroIDSignInAgainButton)
        #expect(page.contains(".postMessage({type:'max-id-sign-in-again'})"))
        #expect(page.contains(">Sign In…</button>"))
        #expect(!page.contains("id=\"dashboard-reload\""))
        #expect(page.contains("Connection Settings…"))
    }

    @Test func `a saved refresh token means the sign in has not ended`() {
        let member = Self.device(memberAccountID: "acct_bob")
        let expired = Self.session(account: "acct_bob", expiresIn: -60, refreshToken: "rt")
        // An issuer or Discovery outage keeps the refresh token; renewal retries without asking.
        #expect(!MacMaxIDDeviceStore.signInEnded(saved: expired, device: member, now: Self.now))
        #expect(!MacMaxIDDeviceStore.signInEnded(
            saved: Self.session(account: "acct_bob", expiresIn: 3600, refreshToken: nil), device: member,
            now: Self.now))
        // The route needs more than a minute left; a renewable session in its last minute is an outage.
        #expect(!MacMaxIDDeviceStore.signInEnded(
            saved: Self.session(account: "acct_bob", expiresIn: 30, refreshToken: "rt"), device: member,
            now: Self.now))
        #expect(MacMaxIDDeviceStore.signInEnded(
            saved: Self.session(account: "acct_bob", expiresIn: 30, refreshToken: nil), device: member,
            now: Self.now))
        // `invalid_grant` deletes the session; one without a refresh token can't be renewed.
        #expect(MacMaxIDDeviceStore.signInEnded(saved: nil, device: member, now: Self.now))
        #expect(MacMaxIDDeviceStore.signInEnded(
            saved: Self.session(account: "acct_bob", expiresIn: -60, refreshToken: nil), device: member,
            now: Self.now))
        // Another account's session can't re-read a member device's auro.
        #expect(MacMaxIDDeviceStore.signInEnded(
            saved: Self.session(account: "acct_eve", expiresIn: 3600, refreshToken: "rt"), device: member,
            now: Self.now))
    }

    @Test func `settings explains an outage without asking to sign in`() {
        let outage = MaxIDSettingsModel.message(MaxIDDeviceRouteError.renewalUnavailable, auro: Self.auro)
        #expect(outage?.contains("Sign in again") == false)
        let ended = MaxIDSettingsModel.message(MaxIDDeviceRouteError.signInRequired, auro: Self.auro)
        #expect(ended?.contains("Sign in again to reconnect to \(Self.auro)") == true)
        #expect(MaxIDSettingsModel.message(MacMaxIDSignInError.cancelled, auro: Self.auro) == nil)
        #expect(MaxIDSettingsModel.message(
            MacMaxIDSignInAgainError.differentAccount(auro: Self.auro), auro: Self.auro)?
            .contains("account this Mac joined \(Self.auro) with") == true)
    }

    @MainActor @Test func `menu offers sign in only while connected to a auro whose sign in ended`() {
        let ended = StatusMenuDescriptor.build(from: .init(connection: .degraded, openAuroIDSignInEnded: true))
        #expect(ended.sections.flatMap(\.entries).contains { $0.id == "action.openAuroIDSignInAgain" })
        let fine = StatusMenuDescriptor.build(from: .init(connection: .degraded))
        #expect(!fine.sections.flatMap(\.entries).contains { $0.id == "action.openAuroIDSignInAgain" })
    }

    private static func device(memberAccountID: String?) -> MacMaxIDDevice {
        .init(
            hostname: self.auro,
            auroID: "auro_1",
            discoveryOrigin: URL(string: "https://discovery.example.test")!,
            deviceEnrollmentID: UUID(),
            nodeEnrollmentID: nil,
            approvedWith: .invite,
            memberRole: memberAccountID == nil ? nil : "member",
            memberAccountID: memberAccountID)
    }

    private static func session(
        account: String, expiresIn: Int64, refreshToken: String?) -> MaxIDDiscoverySession
    {
        .init(token: "ds", accountID: account, email: nil, expiresAt: self.now + expiresIn, refreshToken: refreshToken)
    }
}
