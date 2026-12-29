# dskripchenko/laravel-admin-mascot

An animated mascot for [`dskripchenko/laravel-admin`](https://github.com/dskripchenko/laravel-admin)
panels: a small character that reacts to what people do in the panel, points
them to help and documentation, and can be replaced with your own.

> **Status: design phase.** There is no code and no release yet. This
> repository holds the requirements, the architecture and the decisions the
> package will be built from. Nothing here is installable.

## What it is going to do

- **React to the panel's life without getting in the way.** Think during long
  requests and exports, look at the search, turn serious before a destructive
  action, close its eyes while a password or another secret is typed, cheer or
  wince at results.
- **Help.** Contextual hints, search in the documentation, optionally a local
  language model, and a way to reach your support.
- **Be yours.** One mascot ships in the package. A project can plug in its own
  as a pack of SVG and CSS files described by a `mascot.json`.
- **Stay quiet by default.** People and administrators can pause, mute or turn
  it off. It follows `prefers-reduced-motion`, and it never reads what is typed.

## Documentation

The design documents are internal notes and are written in Russian. User
documentation in English and Russian will appear with the first release.

- [Index of the design documents](docs/internal/README.md)
- [Requirements](docs/internal/requirements.md)
- [Architecture](docs/internal/architecture.md)
- [Decisions (ADR)](docs/adr)
- [Roadmap](docs/internal/roadmap.md)

## Requirements (planned)

PHP 8.2 to 8.5, Laravel 11, 12 or 13, and `dskripchenko/laravel-admin` ^1.83,
the release that is planned to add the frontend extension API this package
needs ([details](docs/internal/core-extension.md)).

## Security

Please report vulnerabilities privately, see [SECURITY.md](SECURITY.md).

## License

MIT, see [LICENSE](LICENSE).
