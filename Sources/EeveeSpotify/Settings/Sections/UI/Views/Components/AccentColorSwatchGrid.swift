import SwiftUI

struct AccentColorSwatchGrid: View {
    @Binding var selectedHex: String

    private static let palette: [String] = [
        "#1ED760", "#0A84FF", "#5E5CE6", "#BF5AF2", "#FF375F",
        "#FF453A", "#FF9F0A", "#FFD60A", "#30D158", "#64D2FF"
    ]

    private let columns = Array(
        repeating: GridItem(.flexible(), spacing: 8),
        count: 5
    )

    var body: some View {
        LazyVGrid(columns: columns, spacing: 10) {
            ForEach(Self.palette, id: \.self) { hex in
                swatch(hex: hex)
            }
        }
        .padding(.vertical, 2)
    }

    private func swatch(hex: String) -> some View {
        let isSelected = selectedHex.uppercased() == hex.uppercased()
        let color = Color(hex: hex)

        return Button {
            selectedHex = hex
        } label: {
            ZStack {
                Circle()
                    .fill(color)
                    .frame(width: 34, height: 34)

                if isSelected {
                    Circle()
                        .stroke(Color.white, lineWidth: 2)
                        .frame(width: 42, height: 42)

                    Image(systemName: "checkmark")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundColor(color.brightness > 0.65 ? .black : .white)
                }
            }
            .frame(width: 44, height: 44)
            .contentShape(Circle())
        }
        .buttonStyle(PlainButtonStyle())
        .accessibilityLabel(Text(verbatim: hex.uppercased()))
    }
}
