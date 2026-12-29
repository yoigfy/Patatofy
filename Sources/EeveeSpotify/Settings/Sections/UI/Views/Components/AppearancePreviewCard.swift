import SwiftUI

struct AppearancePreviewCard: View {
    let options: AppearanceOptions

    private var accentColor: Color {
        options.accentColor
    }

    private var appDesign: Font.Design {
        options.appFont.swiftUIDesign
    }

    private var lyricsDesign: Font.Design {
        options.lyricsFont.swiftUIDesign
    }

    private var titleWeight: Font.Weight {
        options.boldAppText ? .bold : .semibold
    }

    private var artistWeight: Font.Weight {
        options.boldAppText ? .bold : .medium
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 12) {
                ZStack {
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .fill(Color.white.opacity(0.16))

                    Image(systemName: "music.note")
                        .font(.system(size: 20, weight: .bold, design: appDesign))
                        .foregroundColor(.white)
                }
                .frame(width: 46, height: 46)

                VStack(alignment: .leading, spacing: 2) {
                    Text("preview_song_title".localized)
                        .font(.system(size: 16, weight: titleWeight, design: appDesign))
                        .foregroundColor(.white)

                    Text("preview_song_artist".localized)
                        .font(.system(size: 13, weight: artistWeight, design: appDesign))
                        .foregroundColor(.white.opacity(0.7))
                }

                Spacer(minLength: 8)

                Image(systemName: "heart.fill")
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundColor(accentColor)
            }

            VStack(alignment: .leading, spacing: 6) {
                Text("preview_lyrics_active".localized)
                    .font(.system(
                        size: 17 * options.lyricsFontScale,
                        weight: options.lyricsBold ? .bold : .semibold,
                        design: lyricsDesign
                    ))
                    .foregroundColor(options.activeLyricsColor)

                Text("preview_lyrics_inactive".localized)
                    .font(.system(
                        size: 17 * options.lyricsFontScale,
                        weight: options.lyricsBold ? .bold : .regular,
                        design: lyricsDesign
                    ))
                    .foregroundColor(options.inactiveLyricsColor)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.7)

            GeometryReader { proxy in
                ZStack(alignment: .leading) {
                    Capsule()
                        .fill(Color.white.opacity(0.18))

                    Capsule()
                        .fill(accentColor)
                        .frame(width: proxy.size.width * 0.62)
                }
            }
            .frame(height: 4)
        }
        .padding(18)
        .background(
            ZStack {
                Color(hex: "#1F1F1F")

                LinearGradient(
                    colors: [
                        accentColor.opacity(0.55),
                        accentColor.opacity(0.04)
                    ],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            }
        )
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .stroke(Color.white.opacity(0.08), lineWidth: 1)
        )
    }
}
