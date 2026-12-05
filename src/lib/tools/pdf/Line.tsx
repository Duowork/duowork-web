import type { ComponentProps } from "react";
import { StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  line: { fontSize: 9.5, lineHeight: 1.5 },
});

/**
 * Text with the body size and line height. react-pdf mishandles lineHeight set
 * anywhere else: on a Page it stops `render`-prop text (page numbers) drawing at
 * all, and inherited by a Text without its own fontSize it comes out several
 * times too tall. So pages and Views never set it; every Line sets both.
 */
export default function Line({
  style,
  ...props
}: {
  style?: ComponentProps<typeof View>["style"];
  children?: React.ReactNode;
  minPresenceAhead?: number;
}) {
  const extra = Array.isArray(style) ? style : style ? [style] : [];
  return <Text {...props} style={[styles.line, ...extra]} />;
}
