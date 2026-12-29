import SwiftUI
import UIKit

struct EeveeUISettingsView: View {
    @State var appearanceOptions = UserDefaults.appearanceOptions
    @State var lyricsColors = UserDefaults.lyricsColors

    private var accentColor: Color {
        appearanceOptions.accentColor
    }

    private var isReplacingLyrics: Bool {
        UserDefaults.lyricsSource.isReplacingLyrics
    }

    var body: some View {
        List {
            Section(header: Text("appearance_preview".localized)) {
                AppearancePreviewCard(options: appearanceOptions)
                    .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 4, trailing: 16))
                    .listRowBackground(Color.clear)
                    .modifier(ListRowSeparatorHidden())
            }

            accentColorSection()

            appFontSection()

            if isReplacingLyrics {
                lyricsTextSection()
                lyricsBackgroundSection()
            }

            Section(header: Text("interface_section".localized)) {
                Toggle(
                    "dark_popups".localized,
                    isOn: Binding<Bool>(
                        get: { UserDefaults.darkPopUps },
                        set: { UserDefaults.darkPopUps = $0 }
                    )
                )
                .spotifyRowBackground()
            }

            NonIPadSpacerView()
        }
        .listStyle(GroupedListStyle())
        .accentColor(accentColor)
        .modifier(SpotifyListBackgroundModifier())
        .onChange(of: appearanceOptions) { appearanceOptions in
            UserDefaults.appearanceOptions = appearanceOptions
            ThemeHelper.refreshAccentColor()
        }
        .onChange(of: lyricsColors) { lyricsColors in
            UserDefaults.lyricsColors = lyricsColors
        }
        .animation(.default, value: appearanceOptions)
        .animation(.default, value: lyricsColors)
    }

    @ViewBuilder private func accentColorSection() -> some View {
        Section(
            header: Text("accent_color".localized),
            footer: Text("accent_color_description".localized)
        ) {
            AccentColorSwatchGrid(
                selectedHex: $appearanceOptions.accentColorHex
            )
            .padding(.vertical, 4)
            .spotifyRowBackground()

            ColorPicker(
                "custom_color".localized,
                selection: Binding<Color>(
                    get: { Color(hex: appearanceOptions.accentColorHex) },
                    set: { appearanceOptions.accentColorHex = $0.hexString }
                ),
                supportsOpacity: false
            )
            .spotifyRowBackground()
        }
    }

    @ViewBuilder private func appFontSection() -> some View {
        Section(
            header: Text("app_font".localized),
            footer: Text("app_font_description".localized)
        ) {
            Picker(
                "font_style".localized,
                selection: $appearanceOptions.appFont
            ) {
                ForEach(AppFontStyle.allCases) { style in
                    Text(style.localizedTitle).tag(style)
                }
            }
            .pickerStyle(MenuPickerStyle())
            .spotifyRowBackground()

            Toggle(
                "bold_app_text".localized,
                isOn: $appearanceOptions.boldAppText
            )
            .spotifyRowBackground()
        }
    }

    @ViewBuilder private func lyricsTextSection() -> some View {
        Section(
            header: Text("lyrics_text".localized),
            footer: Text("lyrics_text_description".localized)
        ) {
            Picker(
                "lyrics_font".localized,
                selection: $appearanceOptions.lyricsFont
            ) {
                ForEach(AppFontStyle.allCases) { style in
                    Text(style.localizedTitle).tag(style)
                }
            }
            .pickerStyle(MenuPickerStyle())
            .spotifyRowBackground()

            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text("lyrics_font_size".localized)

                    Spacer()

                    Text("\(Int((appearanceOptions.lyricsFontScale * 100).rounded()))%")
                        .foregroundColor(.secondary)
                }

                Slider(
                    value: $appearanceOptions.lyricsFontScale,
                    in: 0.8...1.4,
                    step: 0.05
                )
            }
            .padding(.vertical, 4)
            .spotifyRowBackground()

            Toggle(
                "lyrics_bold".localized,
                isOn: $appearanceOptions.lyricsBold
            )
            .spotifyRowBackground()

            Toggle(
                "custom_lyrics_text_colors".localized,
                isOn: $appearanceOptions.customLyricsTextColors
            )
            .spotifyRowBackground()

            if appearanceOptions.customLyricsTextColors {
                ColorPicker(
                    "active_lyrics_color".localized,
                    selection: lyricColorBinding(\.lyricsActiveLineColorHex),
                    supportsOpacity: false
                )
                .spotifyRowBackground()

                ColorPicker(
                    "inactive_lyrics_color".localized,
                    selection: lyricColorBinding(\.lyricsInactiveLineColorHex),
                    supportsOpacity: false
                )
                .spotifyRowBackground()
            }
        }
    }

    @ViewBuilder private func lyricsBackgroundSection() -> some View {
        Section(
            header: Text("lyrics_background_color_section".localized),
            footer: Text("lyrics_background_color_section_description".localized)
        ) {
            Toggle(
                "display_original_colors".localized,
                isOn: $lyricsColors.displayOriginalColors
            )
            .spotifyRowBackground()

            Toggle(
                "use_static_color".localized,
                isOn: $lyricsColors.useStaticColor
            )
            .spotifyRowBackground()

            if lyricsColors.useStaticColor {
                ColorPicker(
                    "static_color".localized,
                    selection: Binding<Color>(
                        get: { Color(hex: lyricsColors.staticColor) },
                        set: { lyricsColors.staticColor = $0.hexString }
                    ),
                    supportsOpacity: false
                )
                .spotifyRowBackground()
            }
            else {
                VStack(alignment: .leading, spacing: 5) {
                    Text("color_normalization_factor".localized)

                    Slider(
                        value: $lyricsColors.normalizationFactor,
                        in: 0.2...0.8,
                        step: 0.1
                    )
                }
                .padding(.vertical, 4)
                .spotifyRowBackground()
            }
        }
    }

    private func lyricColorBinding(
        _ keyPath: WritableKeyPath<AppearanceOptions, String>
    ) -> Binding<Color> {
        Binding<Color>(
            get: { Color(hex: appearanceOptions[keyPath: keyPath]) },
            set: { appearanceOptions[keyPath: keyPath] = $0.hexString }
        )
    }
}
