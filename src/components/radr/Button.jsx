// The RADR button. Use this on every page instead of styling your own buttons.
// Styles live in src/styles/radr-system.css (.rs-btn).
//
//   <Button onClick={save}>Save</Button>                 full-width red (default)
//   <Button auto>Save</Button>                           red, only as wide as its text
//   <Button variant="ghost">Cancel</Button>              outlined, red on hover
//   <Button variant="cyan">Learn more</Button>           cyan accent
//   <Button size="sm"> or <Button size="lg">             smaller or larger
//   <Button href="/campaigns" auto>Open</Button>         same look, renders as a link
//   <Button href="https://…" external>Docs</Button>      link that opens in a new tab
//
// Any other props (onClick, disabled, type, aria-label…) go straight to the element.
// Buttons default to type="button" so they never submit a form by accident.
export default function Button({
  variant = "primary", // "primary" | "ghost" | "cyan"
  size,                // "sm" | "lg" (omit for the normal size)
  auto = false,        // true = fit to the text instead of filling the row
  href,                // set to render a link instead of a button
  external = false,    // with href: open in a new tab
  className = "",
  children,
  ...rest
}) {
  const classes = [
    "rs-btn",
    variant !== "primary" && `rs-btn--${variant}`,
    size && `rs-btn--${size}`,
    auto && "rs-btn--auto",
    className,
  ].filter(Boolean).join(" ");

  if (href) {
    const extra = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
    return <a className={classes} href={href} {...extra} {...rest}>{children}</a>;
  }
  return <button type="button" className={classes} {...rest}>{children}</button>;
}
