// Types for the `tz-lookup` package (CommonJS, exports a single function).
declare module 'tz-lookup' {
  /** IANA time zone for a coordinate; throws on invalid coordinates. */
  function tzlookup(latitude: number, longitude: number): string;
  export = tzlookup;
}
