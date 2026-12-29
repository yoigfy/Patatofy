# Discontinuation Notice

https://t.me/SpotilifeIPAs/196

![Banner](Images/banner.png?)

# The original EeveeSpotify repository was disabled due to a [DMCA takedown](https://github.com/github/dmca/blob/master/2025/08/2025-08-14-spotify.md). This repository will not contain the IPA packages, as they are most likely the reason for the takedown.

# Patatofy

This tweak makes Spotify think you have a Premium subscription, granting free listening, just like Spotilife, and provides some additional features like custom lyrics.

## How to build a Patatofy IPA using GitHub Actions
> [!NOTE]
> Patatofy does not include or provide Spotify IPAs. You need your own decrypted Spotify IPA to build a Patatofy IPA.

<details>
  <summary>How to build the Patatofy IPA</summary>
  <ol>
    <li>Fork this repository using the fork button on the top right.</li>
    <li>Open the <strong>Actions</strong> tab in your fork. If GitHub shows a button to enable workflows, click it.</li>
    <li>Select <strong>Build Patatofy IPA</strong> and click <strong>Run workflow</strong>.</li>
    <li>Paste a direct download link to your decrypted Spotify IPA in the <strong>Direct download URL to a decrypted Spotify IPA</strong> field.</li>
    <li><strong>NOTE:</strong> The link must point directly to the IPA file, not to a webpage. The workflow checks that the file is a valid Spotify IPA.</li>
    <li>Leave the <strong>macOS runner</strong> field on <code>macos-15-intel</code>. If the job fails with <em>The job was not acquired by Runner of type hosted even after multiple attempts</em>, GitHub had no free runner at that time. Select <code>macos-15</code> for the runner and click <strong>Run workflow</strong> again, or try again later.</li>
    <li>Click <strong>Run workflow</strong> and wait for the build to finish. The workflow builds Patatofy from source, injects it into the Spotify IPA, and creates two files: <code>Patatofy.ipa</code> and <code>Patatofy-patched.ipa</code>.</li>
    <li>Open the finished run and download the <code>Patatofy-IPA-&lt;run number&gt;</code> artifact from the <strong>Artifacts</strong> section.</li>
  </ol>
</details>

Use `Patatofy.ipa` with AltStore, SideStore, Sideloadly, or TrollStore. Use `Patatofy-patched.ipa` if you have a paid certificate from a signing service and need widgets to work. See [common_issues.md](common_issues.md) for more details.

## The History

In January 2024, Spotilife, the only tweak to get Spotify Premium, stopped working on new Spotify versions. I decompiled Spotilife, reverse-engineered Spotify, intercepted requests, etc., and created this tweak.

## Restrictions

Please refrain from opening issues about the following features, as they are server-sided and will **NEVER** work:

- Very High audio quality
- Native playlist downloading (you can download podcast episodes though)
- Jam (hosting a Spotify Jam and joining it remotely requires Premium; only joining in-person works)
- AI DJ/Playlist
- Spotify Connect (When using Spotify Connect, the device will act as a remote control and stream directly to the connected device. This is a server-sided limitation and is beyond the control of Patatofy, so it will behave as if you have a Free subscription while using this feature.)

It's possible to implement downloading locally, but it will never be included in Patatofy (unless someone opens a pull request).

## Lyrics Support

Patatofy replaces Spotify monthly limited lyrics with one of the following four lyrics providers:

- Genius: Offers the best quality lyrics, provides the most songs, and updates lyrics the fastest. Does not and will never be time-synced.

- LRCLIB: The most open service, offering time-synced lyrics. However, it lacks lyrics for many songs.

- Musixmatch: The service Spotify uses. Provides time-synced lyrics for many songs, but you'll need a user token to use this source. To obtain the token, download Musixmatch from the App Store, sign up, then go to Settings > Get help > Copy debug info, and paste it into Patatofy alert. You can also extract the token using MITM.

- PetitLyrics: Offers plenty of time-synced Japanese and some international lyrics.

If the tweak is unable to find a song or process the lyrics, you'll see a "Couldn't load the lyrics for this song" message. The lyrics might be wrong for some songs when using Genius due to how the tweak searches songs. While I've made it work in most cases, kindly refrain from opening issues about it.

## How It Works

**Starting with version 4.0, Patatofy intercepts Spotify requests to load user data, deserializes it, and modifies the parameters in real-time. This method is the best so far and works incredibly stable, so the below explanation is no longer valid for v4.0 and later.**

Upon login, Spotify fetches user data and caches it in the `offline.bnk` file in the `/Library/Application Support/PersistentCache` directory. It uses its proprietary binary format to store data, incorporating a length byte before each value, among other conventions. Certain keys, such as `player-license`, `financial-product`, `streaming-rules`, and others, determine the user abilities.

The tweak patches this file while initializing; Spotify loads it and assumes you have Premium. To be honest, it doesn't really patch due to challenges with dynamic length and varied bytes. The tweak extracts the username from the current `offline.bnk` file and inserts it into `premiumblank.bnk` (a file containing all premium values preset), replacing `offline.bnk`. Spotify may reload user data, and you'll be switched to the Free plan. When this happens, you'll see a popup with quick restart app and reset data actions.

![Hex](Images/hex.png)

Tweak also sets `trackRowsEnabled` in `SPTFreeTierArtistHubRemoteURLResolver` to `true`, so Spotify loads not just track names on the artist page, and adds a liked tracks row to the artist view models, allowing you to see the liked tracks row just like with Premium.

To open Spotify links in sideloaded app, use [OpenSpotifySafariExtension](https://github.com/BillyCurtis/OpenSpotifySafariExtension). Remember to activate it and allow access in Settings > Safari > Extensions.

## Support

Patatofy has always been free and open-source project. However, I started accepting crypto donations if you'd like to support me. I really appreciate it:

USDT (TRC-20): `TK4AZZLEWrahYUkKDG8r8Pr5BmkoFjs5zU`

ETH/USDC/USDT: `0x4eFf79BdfCa9d3BC01a1d145eF343871bb0a3CdF`

BTC: `bc1qspsnjenfq6wgj9a7pmm2xe3up4622wqxlem0g5`

TON: `UQCgt8EfLdT3QOmnC11vsndUBHryi2suTcTOVCQqBgMdmg4l`

LTC: `ltc1qup3v46fm05sxd278r63957wh4qf2esehevpy76`

### Donors

Thanks to the following donors for supporting the project and funding the automatic release workflow:

- [Randy](https://github.com/randy-420)
- [HAMO](https://github.com/hamzaharoon1314)
