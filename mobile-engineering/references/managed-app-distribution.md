# Managed App Distribution

Use this route for an organization's catalog of apps assigned through declarative device management. Consumer App Store submissions and TestFlight use the [release guide](app-store.md). Check the [framework overview](https://developer.apple.com/documentation/managedappdistribution) and confirm the target's `com.apple.developer.managed-app-distribution.install-ui` entitlement and provisioning before attributing a failure to the catalog code.

## Identify the platform

The [iOS type property](https://developer.apple.com/br/documentation/managedappdistribution/managedapp/platform-swift.struct/ios) describes a managed app platform. It cannot tell you the current device OS, select a build destination or set a minimum deployment version. Read the declaration of [ManagedApp.platform](https://developer.apple.com/documentation/managedappdistribution/managedapp/platform-swift.property) in the project's SDK. The iOS 27.3 SDK distinguishes the module's Platform from the nested ManagedApp.Platform. Let Swift infer the comparison type.

For an iOS target with this framework available in its SDK:

```swift
import ManagedAppDistribution

@available(iOS 17.2, *)
func isIOS(_ app: ManagedApp) -> Bool {
    app.platform == .iOS
}
```

For older supported systems, check availability at the call site and offer the appropriate fallback. Check each additional destination independently. Apple lists iOS and iPadOS 17.2, visionOS 2.4, Mac Catalyst and macOS 26.4 for the linked property. These are symbol availability thresholds, separate from the app's deployment policy.

## Verify the catalog

1. Use the assigned catalog from `ManagedAppLibrary`. Keep loading, no assignments, unavailable management and retrieval errors distinct. Use the framework's `ManagedAppView` for a managed entry. [Fetching and displaying managed apps](https://developer.apple.com/documentation/managedappdistribution/fetching-and-displaying-managed-apps)
2. Exercise matching and other platforms, empty results and retry behavior with controlled fixtures. Confirm a refresh updates visible assignments. Keep user-initiated installation and progress under the framework's control.
3. On an authorized managed test device, check assignment visibility, requested installation, progress and launch for a designated test app when in scope. Report the signed build, OS and observed states. Without that setup, identify which steps remain unverified. A successful type check cannot demonstrate entitlement, enrollment or delivery.
