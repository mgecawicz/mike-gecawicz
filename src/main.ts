// The page itself is index.html. This only adds the parts that move.
// React loads on demand: for the Lab demos when they get close, and for /pay.

if (/^\/pay\/?$/.test(location.pathname)) {
  // Amplify rewrites every path to index.html, so /pay takes the page over.
  void import("./pay-entry").then((m) => m.mount());
} else {
  void import("./home");
}
