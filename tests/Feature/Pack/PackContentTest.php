<?php

declare(strict_types=1);

use Dskripchenko\LaravelAdminMascot\Pack\CssValidator;
use Dskripchenko\LaravelAdminMascot\Pack\PackValidator;
use Dskripchenko\LaravelAdminMascot\Pack\SvgSanitizer;
use Dskripchenko\LaravelAdminMascot\Tests\Support\PackFiles;

afterEach(fn () => PackFiles::clean());

function svgOf(string $inner, string $attributes = ''): string
{
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"'.$attributes.'>'.$inner.'</svg>';
}

/**
 * @param  list<string>  $errors
 */
function has(array $errors, string $needle): bool
{
    foreach ($errors as $error) {
        if (str_contains($error, $needle)) {
            return true;
        }
    }

    return false;
}

it('refuses what an SVG must not carry, and passes nothing of it on', function (string $svg, string $message): void {
    $result = (new SvgSanitizer)->sanitize($svg, 'tiny.svg');

    expect($result->svg)->toBeNull()
        ->and(has($result->errors, $message))->toBeTrue(implode("\n", $result->errors));
})->with([
    'a script' => [svgOf('<script>alert(1)</script>'), '<script> is not allowed'],
    'a handler on an element' => [svgOf('<rect width="1" height="1" onload="alert(1)"/>'), 'event handler attributes (onload)'],
    'a handler on the root' => [svgOf('<rect/>', ' onclick="alert(1)"'), 'event handler attributes (onclick)'],
    'a foreignObject' => [svgOf('<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>'), '<foreignObject> is not allowed'],
    'an image' => [svgOf('<image href="https://evil.test/a.png"/>'), '<image> is not allowed'],
    'a link' => [svgOf('<a href="javascript:alert(1)"><rect/></a>'), '<a> is not allowed'],
    'a style element' => [svgOf('<style>@import url(https://evil.test/a.css);</style>'), '<style> is not allowed'],
    'a style attribute' => [svgOf('<rect style="fill:red"/>'), 'the style attribute is not allowed'],
    'a filter' => [svgOf('<defs><filter id="f"><feGaussianBlur stdDeviation="2"/></filter></defs>'), '<filter> is not allowed'],
    'an animation element' => [svgOf('<rect><animate attributeName="x" to="9"/></rect>'), '<animate> is not allowed'],
    'a set element' => [svgOf('<rect><set attributeName="x" to="9"/></rect>'), '<set> is not allowed'],
    'a text element' => [svgOf('<text>hi</text>'), '<text> is not allowed'],
    'a use with an outside link' => [svgOf('<use href="https://evil.test/a.svg#x"/>'), 'the value of href is not allowed'],
    'a use with a data link' => [svgOf('<use href="data:image/svg+xml;base64,PHN2Zy8+"/>'), 'the value of href is not allowed'],
    'an xlink link' => [svgOf('<g id="a"/><use xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="#a"/>'), 'the attribute xlink:href is not allowed'],
    'a link on a path' => [svgOf('<path d="M0 0" href="#a"/>'), 'the attribute href is not allowed on <path>'],
    'a paint from outside' => [svgOf('<rect fill="url(https://evil.test/x.svg#a)"/>'), 'the value of fill is not allowed'],
    'a clip from outside' => [svgOf('<rect clip-path="url(https://evil.test/x.svg#a)"/>'), 'the value of clip-path is not allowed'],
    'a reference with nothing to point at' => [svgOf('<rect fill="url(#nope)"/>'), 'the reference to #nope has no element'],
    'a use with nothing to point at' => [svgOf('<use href="#nope"/>'), 'the reference to #nope has no element'],
    'a use of a use' => [svgOf('<g id="a"><use href="#b"/></g><g id="b"><rect/></g><use href="#a"/>'), 'may not point at an element that holds another <use>'],
    'an element of another namespace' => [svgOf('<x:foo xmlns:x="urn:evil"/>'), '<x:foo> is not an SVG element'],
    'an HTML root' => ['<html xmlns="http://www.w3.org/1999/xhtml"><body/></html>', 'the root element must be <svg>'],
    'an entity' => ['<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]>'.svgOf('<title>&x;</title>'), 'a DOCTYPE or an entity declaration is not allowed'],
    'an entity bomb' => ['<!DOCTYPE svg [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;&a;&a;">]>'.svgOf('<title>&b;</title>'), 'a DOCTYPE or an entity declaration is not allowed'],
    'text in a shape' => [svgOf('<rect>hello</rect>'), 'text is not allowed inside <rect>'],
    'a processing instruction' => [svgOf('<?php echo 1; ?><rect/>'), 'processing instruction'],
    'a data attribute' => [svgOf('<rect data-state="idle"/>'), 'the attribute data-state is not allowed on <rect>'],
    'editor metadata' => [svgOf('<rect xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" inkscape:label="x"/>'), 'remove the editor metadata'],
    'a bad path' => [svgOf('<path d="M0 0 L url(x)"/>'), 'the value of d is not allowed'],
    'a bad transform' => [svgOf('<g transform="translate(1) url(#x)"/>'), 'the value of transform is not allowed'],
    'a bad number' => [svgOf('<rect width="1; evil"/>'), 'the value of width is not allowed'],
    'twice the same id' => [svgOf('<g id="a"/><g id="a"/>'), 'the id "a" is used twice'],
    'a class of the interface' => [svgOf('<g class="eye bubble"/>'), 'the class "bubble" is used by the mascot\'s own interface'],
    'the class of the card' => [svgOf('<g class="card"/>'), 'the class "card" is used by the mascot\'s own interface'],
    'a class of a part of the card' => [svgOf('<g class="card-title"/>'), 'the class "card-title" is used by the mascot\'s own interface'],
    'the class of the ring' => [svgOf('<g class="point-ring"/>'), 'the class "point-ring" is used by the mascot\'s own interface'],
    'the class of the badge' => [svgOf('<g class="badge"/>'), 'the class "badge" is used by the mascot\'s own interface'],
    'no viewBox' => ['<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>', 'needs a viewBox'],
    'deep nesting' => [svgOf(str_repeat('<g>', 40).str_repeat('</g>', 40)), 'nested deeper than 32 levels'],
    'broken XML' => ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><g></svg>', 'tiny.svg:1:'],
    'not UTF-8' => ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1 1\"><title>\xFF</title></svg>", 'the file is not UTF-8'],
]);

it('passes the drawings a pack really needs', function (): void {
    $svg = svgOf(
        '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mascot-body)"/><stop offset="100%" stop-color="#000" stop-opacity="0.5"/></linearGradient>'
        .'<clipPath id="c"><circle cx="48" cy="48" r="40"/></clipPath><symbol id="s" viewBox="0 0 10 10"><path d="M0 0L10 10z"/></symbol></defs>'
        .'<g clip-path="url(#c)" transform="translate(1 2) rotate(5)" opacity="0.9"><rect class="body a-b" x="1" y="1" width="50%" height="9" rx="2" fill="url(#g)" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 9"/></g>'
        .'<use href="#s" x="2" y="2" width="9" height="9"/><polygon points="0,0 1,1 2,0"/><title>A ball</title>',
        ' width="96" height="96" preserveAspectRatio="xMidYMid meet"',
    );
    $result = (new SvgSanitizer)->sanitize($svg, 'tiny.svg');

    expect($result->errors)->toBe([])
        ->and($result->ids)->toBe(['g', 'c', 's'])
        ->and($result->svg)->toContain('<use href="#s"')
        ->and($result->svg)->not->toContain('<!--');
});

it('refuses what a stylesheet must not carry', function (string $css, string $message): void {
    $errors = (new CssValidator)->validate($css, 'tiny.css');

    expect(has($errors, $message))->toBeTrue(implode("\n", $errors) ?: 'no errors');
})->with([
    'an import' => ['@import url("https://evil.test/a.css");', 'the rule @import is not allowed'],
    'an import of a file' => ['@import "a.css";', 'the rule @import is not allowed'],
    'a font face' => ['@font-face { font-family: x; src: url(https://evil.test/f.woff); }', 'the rule @font-face is not allowed'],
    'a media query' => ['@media (min-width: 1px) { .body { fill: red; } }', 'the rule @media is not allowed'],
    'a namespace' => ['@namespace svg url(http://www.w3.org/2000/svg);', 'the rule @namespace is not allowed'],
    'an outside paint' => ['.body { fill: url(https://evil.test/x.svg#a); }', 'url() may only point at an element'],
    'a quoted url' => ['.body { fill: url("#a"); }', 'url() may only point at an element'],
    'a url in a custom property' => ['.body { --x: url(https://evil.test/a); }', 'url() may only point at an element'],
    'a url in another property' => ['.body { background: url(#a); }', 'the property background is not allowed'],
    'position' => ['.body { position: fixed; }', 'the property position is not allowed'],
    'content' => ['.body { content: "x"; }', 'the property content is not allowed'],
    'a filter' => ['.body { filter: blur(2px); }', 'the property filter is not allowed'],
    'a backdrop filter' => ['.body { backdrop-filter: blur(2px); }', 'the property backdrop-filter is not allowed'],
    'behavior' => ['.body { behavior: url(x.htc); }', 'the property behavior is not allowed'],
    'a size' => ['.body { width: 100vw; }', 'the property width is not allowed'],
    'an expression' => ['.body { fill: expression(alert(1)); }', 'the function expression() is not allowed'],
    'an attr function' => ['.body { fill: attr(x); }', 'the function attr() is not allowed'],
    'an image set' => ['.body { fill: image-set("a.png" 1x); }', 'the function image-set() is not allowed'],
    'a string in a value' => ['.body { fill: var(--a, "x"); }', 'characters that are not allowed'],
    'a javascript url' => ['.body { fill: javascript:alert(1); }', 'the function alert() is not allowed'],
    'important' => ['.body { fill: red !important; }', '!important is not allowed'],
    'an escape' => ['.body { fill: \\75rl(x); }', 'CSS escapes (a backslash) are not allowed'],
    'the host' => [':host { transform: none; }', 'cannot use ":host"'],
    'a pseudo element' => ['.body::before { opacity: 0; }', 'cannot use "::before"'],
    'a hover' => ['.body:hover { opacity: 0; }', 'cannot use ":hover"'],
    'a page element' => ['body .eye { fill: red; }', 'the element body cannot be used'],
    'a link element' => ['a { fill: red; }', 'the element a cannot be used'],
    'a class of the interface' => ['.bubble { fill: red; }', 'the class bubble is used by the mascot\'s own interface'],
    'the class of the card' => ['.card { fill: red; }', 'the class card is used by the mascot\'s own interface'],
    'a class of a part of the card' => ['.card-close { fill: red; }', 'the class card-close is used by the mascot\'s own interface'],
    'the class of the ring' => ['.point-ring { fill: red; }', 'the class point-ring is used by the mascot\'s own interface'],
    'an attribute selector' => ['.eye[href] { fill: red; }', 'the attribute href cannot be used in a selector'],
    'a nested selector function' => ['.eye:not(:is(.a)) { fill: red; }', 'selector functions cannot be nested'],
    'an empty selector' => ['.a, { fill: red; }', 'an empty selector'],
    'a nested rule' => ['.body { .eye { fill: red; } }', 'nested rules are not allowed'],
    'a block left open' => ['.body { fill: red;', 'a block is not closed'],
    'a comment left open' => ['.body { fill: red; } /* the end', 'a comment is not closed'],
    'a stray bracket' => ['} .body { fill: red; }', 'unexpected "}"'],
    'a rule without a block' => ['.body;', 'unexpected ";"'],
    'a declaration without a colon' => ['.body { fill red; }', 'a declaration needs a colon'],
    'a declaration without a value' => ['.body { fill: ; }', 'fill has no value'],
    'a property in a keyframe' => ['@keyframes x { 50% { position: absolute; } }', 'the property position is not allowed'],
    'a bad keyframe selector' => ['@keyframes x { sideways { opacity: 0; } }', 'a keyframe must be from, to or a percentage'],
    'not UTF-8' => ["/* \xFF */ .body { fill: red; }", 'the file is not UTF-8 text'],
]);

it('tells the line of a problem', function (): void {
    $errors = (new CssValidator)->validate(".body { fill: red; }\n\n.eye {\n  position: fixed;\n}\n", 'tiny.css');

    expect($errors)->toBe(['tiny.css:4: the property position is not allowed, a pack changes transform, opacity, fill, stroke, animation and transition']);
});

it('keeps what a stylesheet of a pack really needs', function (): void {
    $css = <<<'CSS'
    /* A comment with url(https://evil.test) and a {brace} is only a comment. */
    svg { --mascot-signal: var(--mascot-accent); --look: calc(var(--look-x, 0) * 2.4px); }
    svg[data-state="danger"] { --mascot-signal: var(--mascot-warn); }
    svg[data-state="idle"][data-modifiers~="life"]:not([data-modifiers~="paused"]):not([data-move]) .glance { animation: glance 29s ease-in-out calc(var(--life-a, 0) * 1s) infinite; }
    svg > g + g ~ rect:not(.x, .y):nth-child(2n+1):first-child, linearGradient stop { opacity: .5; }
    .body { fill: url( #grad ); stroke: url(#grad); transform: translate(calc(var(--look-x, 0) * 3px), 2px) rotate(-3deg); transform-box: fill-box; transform-origin: 48px 84px; transition: transform 0.2s cubic-bezier(.2, .8, .2, 1); }
    svg[data-modifiers~="concern"] .alarm { opacity: 1; }
    .eye { stroke-dasharray: 58 219; stop-color: rgb(0 0 0 / 50%); visibility: hidden; }
    @keyframes glance { from { transform: none; } 96.5% { transform: translateX(-3.5px); } to, 100% { transform: none; } }
    CSS;

    expect((new CssValidator)->validate($css, 'tiny.css'))->toBe([]);
});

it('does not stop at the first problem of a pack', function (): void {
    $report = app(PackValidator::class)->validate(PackFiles::make(
        ['id' => 'noisy', 'license' => null],
        svg: svgOf('<script/><rect onload="x()"/>'),
        css: '@import "a.css"; .body { position: fixed; }',
    ));

    expect($report->valid())->toBeFalse()
        ->and($report->svg)->toBeNull()
        ->and($report->css)->toBeNull()
        ->and(has($report->errors, 'license: is required'))->toBeTrue()
        ->and(has($report->errors, '<script> is not allowed'))->toBeTrue()
        ->and(has($report->errors, 'event handler attributes (onload)'))->toBeTrue()
        ->and(has($report->errors, 'the rule @import is not allowed'))->toBeTrue()
        ->and(has($report->errors, 'the property position is not allowed'))->toBeTrue();
});
