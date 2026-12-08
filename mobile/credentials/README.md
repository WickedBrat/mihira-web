# Store credentials

Everything in this folder except this README and `.gitignore` is ignored by git: these are private keys.

| File | Used by |
|---|---|
| `google-play-service-account.json` | `fastlane android listing`, `eas submit --platform android` |
| `app-store-connect-api-key.json` + `AuthKey_<KEYID>.p8` | `fastlane ios listing` |

## Google Play service account

1. In [Google Cloud Console](https://console.cloud.google.com/), pick (or create) a project and enable the
   **Google Play Android Developer API**.
2. IAM & Admin → Service accounts → Create service account (no roles needed) → open it → Keys →
   Add key → JSON. Save the download here as `google-play-service-account.json`.
3. In [Play Console](https://play.google.com/console) → Users and permissions → Invite new users: paste the
   service account's email, add the Mihira app, and allow at least **Edit store listing, pricing and
   distribution** (add **Release** permissions too if `eas submit` should use it). New access can take a few
   minutes to start working.

## App Store Connect API key

1. [App Store Connect](https://appstoreconnect.apple.com/) → Users and Access → Integrations →
   App Store Connect API → Team Keys → Generate API Key, access **App Manager**.
2. Download the `.p8` (Apple lets you download it only once) and save it here as `AuthKey_<KEYID>.p8`.
3. Create `app-store-connect-api-key.json` here with the Key ID and the Issuer ID shown on that page:

```json
{
  "key_id": "<KEYID>",
  "issuer_id": "<ISSUER-ID>",
  "key_filepath": "credentials/AuthKey_<KEYID>.p8",
  "in_house": false
}
```

## Uploading the listings

From `mobile/`:

```sh
fastlane android listing
fastlane ios listing
```

Neither command uploads a build or submits anything for review.
