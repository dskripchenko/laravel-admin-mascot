# Pebble

A small pack for `laravel-admin-mascot`: a grey stone with moss and two eyes. It is the second example of the
[pack format](../../en/packs.md), next to the built-in "Ball". It draws five states (`idle`, `sleep`, `thinking`,
`success`, `error`), one pose (`nod`) and sends the others to the ones it has with `fallbacks`.

## Try it

The `docs` folder is not part of the Composer package, so copy this folder from the repository into your project, for
example to `resources/mascot/pebble`, and list its parent in `config/admin-mascot.php`:

```php
'packs' => [resource_path('mascot')],
```

Then choose "Pebble" under "Character pack" on the mascot settings page. The check on its own:

```bash
php artisan mascot:validate path/to/pebble
```

## Make your own

Copy the folder, change `id`, `name` and the files, run `mascot:validate` until it says the pack is valid. Every
rule is in [Your own character](../../en/packs.md).

## Licence

Author: Denis Skripchenko. The artwork is released under the MIT licence, as `license` in `mascot.json` says.
