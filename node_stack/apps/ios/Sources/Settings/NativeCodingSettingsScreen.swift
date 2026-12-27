import MaxChatUI
import SwiftUI

/// Settings › Coding: which pull request pills the chat shows, and where this device opens pull requests.
struct NativeCodingSettingsScreen: View {
    @AppStorage(MaxPullRequestPillFilter.defaultsKey)
    private var pullRequestPills = MaxPullRequestPillFilter.all
    @AppStorage(MaxPullRequestOpenTarget.defaultsKey)
    private var openPullRequestsIn = MaxPullRequestOpenTarget.openAuro

    var body: some View {
        Form {
            Section {
                Picker(selection: self.$pullRequestPills) {
                    Text("All").font(MaxType.body).tag(MaxPullRequestPillFilter.all)
                    Text("Open and drafts").font(MaxType.body).tag(MaxPullRequestPillFilter.openAndDrafts)
                    Text("None").font(MaxType.body).tag(MaxPullRequestPillFilter.none)
                } label: {
                    Text("Pull request pills").font(SettingsType.label)
                }
                .settingsMenuPicker()
                .accessibilityIdentifier("coding-pull-request-pills")

                Picker(selection: self.$openPullRequestsIn) {
                    Text("Max").font(MaxType.body).tag(MaxPullRequestOpenTarget.openAuro)
                    Text("GitHub").font(MaxType.body).tag(MaxPullRequestOpenTarget.gitHub)
                } label: {
                    Text("Open pull requests in").font(SettingsType.label)
                }
                .settingsMenuPicker()
                .accessibilityIdentifier("coding-open-pull-requests")
            }
        }
        .navigationTitle("Coding")
    }
}
