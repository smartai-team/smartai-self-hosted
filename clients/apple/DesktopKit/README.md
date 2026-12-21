# Mac computer control

1. Open a direct agent conversation on your Mac and choose **Use this Mac**.
2. Type a task, or select **Dictate task** and speak. Dictation requires a microphone, Speech Recognition permission and an on-device recognizer for your language. **Use transcript** appends to the draft. Canceling or timing out discards the recording. Review the text before selecting **Choose window**.
3. Try `scroll down`, `scroll up` or `click label Next`. Select a visible window. These commands use local window capture and, for a click, local text recognition. They do not call an AI model. A click needs one matching label and your approval of the marked point.
4. For multi-step tasks, **Plan on this Mac** uses Apple Intelligence on a supported Mac. A task can navigate one app window for up to eight steps or five minutes. Review marked clicks and the exact text before writing a Mail reply draft or entering text in a new blank TextEdit document. Stop from the task panel, Escape while the panel has focus, or the Mac menu bar. Stopping cannot undo completed steps.

Cloud starts with on-device planning. A signed-in, current, unarchived chat is required. The app checks the workspace and sends a result to the original chat. Only an action summary is saved. Planner responses stay in the panel. On-device planning does not make the workspace connection offline. Only use the remote planning option with a server that implements Mac planning. Choosing a window in that mode shares the selected app name, task and window text or selected Mail content with the workspace AI and may consume model usage. Review each image before sharing it.

In the self-hosted Mac app, connect to your own workspace and select **Use this Mac** below it. The workspace provider is the initial planner. Turn on **Plan on this Mac** to use Apple Intelligence instead. The server must support computer sessions and result storage. Check Recent runs for the saved result.

## Verification before distribution

Use a separate test profile and disposable documents. Check microphone refusal, cancel mid-dictation, ambiguous windows, duplicate labels, unexpected focus changes, lock during approval, and Stop while awaiting a proposal. Verify that an approved action only reaches the intended target and that a saved result appears once after reloading. Never test with real messages or payment controls.

Screen Recording, Accessibility and, for supported draft actions, Automation are granted to the Mac app by the owner as needed. A sandboxed developer build can exercise the test doubles but may prevent cross-app input. Validate a signed direct-download build on a dedicated Mac before distributing. The iPhone and iPad builds do not embed DesktopKit.

For local development, build the Mac Catalyst destination with `MacSigning/Local.xcconfig`, `SAT_MAC_ENTITLEMENTS=MacSigning/Direct.entitlements`, and `ENABLE_APP_SANDBOX=NO`. Sign the embedded code and host with the same development identity when testing macOS privacy permissions. Use `MacSigning/Direct.xcconfig` for a direct-download release with the team's Developer ID Application certificate, matching capability profile and notarization.
