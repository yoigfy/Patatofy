import SwiftUI

struct SpotifyListBackgroundModifier: ViewModifier {
    @ViewBuilder
    func body(content: Content) -> some View {
        if #available(iOS 16.0, *) {
            content
                .scrollContentBackground(.hidden)
                .background(Color(hex: "#121212").ignoresSafeArea())
        }
        else {
            content
        }
    }
}

extension View {
    func spotifyRowBackground() -> some View {
        listRowBackground(Color(hex: "#242424"))
    }
}
