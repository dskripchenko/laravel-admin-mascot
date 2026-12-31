<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

use DOMAttr;
use DOMDocument;
use DOMElement;
use DOMNode;
use DOMXPath;

/**
 * Cleans the SVG of a pack by lists of what is allowed (PCK-05).
 *
 * The result is built anew from the allowed nodes of the source, so what comes
 * out is never the source text. Whatever the source holds beyond the lists is
 * reported as an error: a pack that carries it is not loaded, which tells its
 * author instead of dropping parts of the drawing without a word.
 */
final class SvgSanitizer
{
    public const SVG_NS = 'http://www.w3.org/2000/svg';

    /** The elements a pack may use. No text, no filters, no scripts, no images, no animation elements. */
    public const ELEMENTS = [
        'svg', 'g', 'defs', 'symbol', 'use', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline',
        'polygon', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'title', 'desc',
    ];

    /** The classes the mascot's own bubble, menu, card and button use in the same shadow root, besides `card-…`. */
    public const RESERVED_CLASSES = [
        'bubble', 'menu', 'item', 'root', 'restore', 'trigger', 'character', 'separator', 'badge', 'card', 'point-ring',
    ];

    /** Whether the mascot's own interface uses the class: the listed names and every name that starts with `card-`. */
    public static function isReservedClass(string $class): bool
    {
        return in_array($class, self::RESERVED_CLASSES, true) || str_starts_with($class, 'card-');
    }

    private const MAX_DEPTH = 32;

    private const MAX_ERRORS = 50;

    private const NUMBER = '/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?(?:px|%|em|rem)?$/';

    private const COLOUR = '/^(?:none|currentColor|transparent|#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|(?:rgb|rgba|hsl|hsla|hwb|oklch|oklab|lab|lch)\(\s*[0-9a-zA-Z.%\s,\/+-]+\)|[a-zA-Z]+)$/';

    private const REFERENCE = '/^url\(\s*#([A-Za-z_][A-Za-z0-9_.:-]*)\s*\)$/';

    private const VARIABLE = '/^var\(\s*--[A-Za-z0-9_-]+\s*(?:,\s*[#A-Za-z0-9().%\s,+-]+)?\)$/';

    private const TRANSFORM = '/^(?:\s*(?:matrix|translate|scale|rotate|skewX|skewY)\s*\([0-9eE.,+\s-]*\)\s*,?)*$/';

    private const ENUMS = [
        'stroke-linecap' => ['butt', 'round', 'square'],
        'stroke-linejoin' => ['miter', 'round', 'bevel', 'miter-clip', 'arcs'],
        'fill-rule' => ['nonzero', 'evenodd'],
        'clip-rule' => ['nonzero', 'evenodd'],
        'gradientUnits' => ['userSpaceOnUse', 'objectBoundingBox'],
        'clipPathUnits' => ['userSpaceOnUse', 'objectBoundingBox'],
        'maskUnits' => ['userSpaceOnUse', 'objectBoundingBox'],
        'maskContentUnits' => ['userSpaceOnUse', 'objectBoundingBox'],
        'spreadMethod' => ['pad', 'reflect', 'repeat'],
        'visibility' => ['visible', 'hidden'],
    ];

    private const NUMERIC = [
        'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy', 'fr', 'width', 'height', 'offset',
        'stroke-width', 'stroke-miterlimit', 'stroke-dashoffset', 'opacity', 'fill-opacity', 'stroke-opacity', 'stop-opacity',
    ];

    /** @var list<string> */
    private array $errors = [];

    /** @var list<string> */
    private array $references = [];

    private string $label = '';

    public function sanitize(string $source, string $label): SanitizedSvg
    {
        $this->errors = [];
        $this->references = [];
        $this->label = $label;

        // A document type is where external entities and entity bombs live; nothing a drawing needs.
        if (preg_match('/<!\s*(?:DOCTYPE|ENTITY)/i', $source) === 1) {
            $this->error(null, 'a DOCTYPE or an entity declaration is not allowed');

            return new SanitizedSvg(null, [], $this->errors);
        }

        $document = $this->parse($source);
        if ($document === null) {
            return new SanitizedSvg(null, [], $this->errors);
        }

        $root = $document->documentElement;
        if ($root === null || $root->namespaceURI !== self::SVG_NS || $root->localName !== 'svg') {
            $this->error($root, 'the root element must be <svg> in the namespace '.self::SVG_NS);

            return new SanitizedSvg(null, [], $this->errors);
        }
        if (! $root->hasAttribute('viewBox')) {
            $this->error($root, 'the root <svg> needs a viewBox, so that the picture scales');
        }

        $out = new DOMDocument('1.0', 'UTF-8');
        $out->formatOutput = false;
        $copy = $this->copyElement($root, $out, 0);
        if ($copy !== null) {
            $out->appendChild($copy);
        }

        $ids = $this->checkIds($out);
        $this->checkReferences($out, $ids);

        $svg = $this->errors === [] && $out->documentElement !== null ? $out->saveXML($out->documentElement) : null;

        return new SanitizedSvg($svg === false ? null : $svg, $ids, $this->errors);
    }

    private function parse(string $source): ?DOMDocument
    {
        if (! mb_check_encoding($source, 'UTF-8')) {
            $this->error(null, 'the file is not UTF-8');

            return null;
        }

        $previous = libxml_use_internal_errors(true);
        libxml_clear_errors();
        $document = new DOMDocument;
        $loaded = $document->loadXML($source, LIBXML_NONET | LIBXML_NOCDATA);
        foreach (libxml_get_errors() as $problem) {
            if ($problem->level >= LIBXML_ERR_ERROR) {
                $this->errors[] = $this->label.':'.$problem->line.': '.trim($problem->message);
            }
        }
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        return $loaded && $this->errors === [] ? $document : null;
    }

    private function copyElement(DOMElement $source, DOMDocument $out, int $depth): ?DOMElement
    {
        if ($depth > self::MAX_DEPTH) {
            $this->error($source, 'elements are nested deeper than '.self::MAX_DEPTH.' levels');

            return null;
        }
        if ($source->namespaceURI !== self::SVG_NS) {
            $this->error($source, '<'.$source->nodeName.'> is not an SVG element');

            return null;
        }
        $name = $source->localName;
        if (! in_array($name, self::ELEMENTS, true)) {
            $this->error($source, '<'.$name.'> is not allowed');

            return null;
        }

        $copy = $out->createElementNS(self::SVG_NS, $name);
        foreach ($source->attributes ?? [] as $attribute) {
            $this->copyAttribute($source, $attribute, $copy);
        }

        foreach ($source->childNodes as $child) {
            $this->copyChild($child, $source, $copy, $out, $depth);
        }

        return $copy;
    }

    private function copyChild(DOMNode $child, DOMElement $source, DOMElement $copy, DOMDocument $out, int $depth): void
    {
        if ($child instanceof DOMElement) {
            $inner = $this->copyElement($child, $out, $depth + 1);
            if ($inner !== null) {
                $copy->appendChild($inner);
            }

            return;
        }

        if ($child->nodeType === XML_COMMENT_NODE) {
            return;
        }
        if ($child->nodeType === XML_TEXT_NODE || $child->nodeType === XML_CDATA_SECTION_NODE) {
            $text = $child->textContent;
            if (trim($text) === '') {
                return;
            }
            if (in_array($source->localName, ['title', 'desc'], true) && mb_strlen($text) <= 200) {
                $copy->appendChild($out->createTextNode($text));
            } else {
                $this->error($source, 'text is not allowed inside <'.$source->localName.'>, only a short <title> or <desc>');
            }

            return;
        }

        $this->error($source, 'a processing instruction or another special node is not allowed');
    }

    private function copyAttribute(DOMElement $element, DOMAttr $attribute, DOMElement $copy): void
    {
        $name = $attribute->name;
        $value = $attribute->value;

        if ($attribute->namespaceURI !== null) {
            $this->error($element, 'the attribute '.$attribute->nodeName.' is not allowed, remove the editor metadata (SVGO does it)');

            return;
        }

        $problem = $this->attributeProblem($element->localName ?? '', $name, $value);
        if ($problem !== null) {
            $this->error($element, $problem);

            return;
        }

        $copy->setAttribute($name, $value);
    }

    private function attributeProblem(string $element, string $name, string $value): ?string
    {
        if (strlen($value) > 65536) {
            return 'the attribute '.$name.' is too long';
        }
        if (str_starts_with(strtolower($name), 'on')) {
            return 'event handler attributes ('.$name.') are not allowed';
        }
        if ($name === 'style') {
            return 'the style attribute is not allowed, put the rules into the CSS file';
        }

        $ok = match (true) {
            $name === 'id' => preg_match('/^[A-Za-z_][A-Za-z0-9_.:-]{0,63}$/', $value) === 1,
            $name === 'class' => $this->classes($value) !== null,
            $name === 'href' => $element === 'use' ? preg_match('/^#[A-Za-z_][A-Za-z0-9_.:-]*$/', $value) === 1 : null,
            $name === 'viewBox' => preg_match('/^\s*[+-]?[\d.eE+-]+(?:[\s,]+[+-]?[\d.eE+-]+){3}\s*$/', $value) === 1,
            $name === 'preserveAspectRatio' => preg_match('/^(?:none|x(?:Min|Mid|Max)Y(?:Min|Mid|Max))(?:\s+(?:meet|slice))?$/', $value) === 1,
            $name === 'd' => preg_match('/^[MmLlHhVvCcSsQqTtAaZz0-9\s.,eE+-]*$/', $value) === 1,
            $name === 'points' => preg_match('/^[0-9\s.,eE+-]*$/', $value) === 1,
            $name === 'transform' || $name === 'gradientTransform' => preg_match(self::TRANSFORM, $value) === 1,
            $name === 'stroke-dasharray' => $value === 'none' || preg_match('/^(?:[+-]?[\d.eE+-]+%?[\s,]*)+$/', $value) === 1,
            in_array($name, self::NUMERIC, true) => preg_match(self::NUMBER, $value) === 1,
            in_array($name, ['fill', 'stroke', 'stop-color'], true) => $this->paint($value),
            in_array($name, ['clip-path', 'mask'], true) => $value === 'none' || $this->reference($value) !== null,
            isset(self::ENUMS[$name]) => in_array($value, self::ENUMS[$name], true),
            default => null,
        };

        if ($ok === null) {
            return 'the attribute '.$name.' is not allowed on <'.$element.'>';
        }
        if ($ok === false) {
            return 'the value of '.$name.' is not allowed: '.$this->excerpt($value);
        }

        if ($name === 'class') {
            foreach ($this->classes($value) ?? [] as $class) {
                if (self::isReservedClass($class)) {
                    return 'the class "'.$class.'" is used by the mascot\'s own interface, choose another name';
                }
            }
        }
        $this->remember($name, $value);

        return null;
    }

    private function remember(string $name, string $value): void
    {
        $target = $name === 'href' ? ltrim($value, '#') : $this->reference($value);
        if ($target !== null && $target !== '') {
            $this->references[] = $target;
        }
    }

    private function paint(string $value): bool
    {
        if (preg_match(self::COLOUR, $value) === 1 || preg_match(self::VARIABLE, $value) === 1) {
            return true;
        }

        return $this->reference($value) !== null;
    }

    private function reference(string $value): ?string
    {
        return preg_match(self::REFERENCE, trim($value), $match) === 1 ? $match[1] : null;
    }

    /**
     * @return list<string>|null
     */
    private function classes(string $value): ?array
    {
        $names = preg_split('/\s+/', trim($value), -1, PREG_SPLIT_NO_EMPTY);
        if ($names === false || $names === []) {
            return null;
        }
        foreach ($names as $class) {
            if (preg_match('/^[A-Za-z_][A-Za-z0-9_-]*$/', $class) !== 1) {
                return null;
            }
        }

        return $names;
    }

    /**
     * @return list<string> The ids of the cleaned drawing.
     */
    private function checkIds(DOMDocument $out): array
    {
        $ids = [];
        foreach ((new DOMXPath($out))->query('//*[@id]') ?: [] as $element) {
            if (! $element instanceof DOMElement) {
                continue;
            }
            $id = $element->getAttribute('id');
            if (in_array($id, $ids, true)) {
                $this->error(null, 'the id "'.$id.'" is used twice');
            }
            $ids[] = $id;
        }

        return $ids;
    }

    /**
     * @param  list<string>  $ids
     */
    private function checkReferences(DOMDocument $out, array $ids): void
    {
        foreach (array_unique($this->references) as $target) {
            if (! in_array($target, $ids, true)) {
                $this->error(null, 'the reference to #'.$target.' has no element to point at');
            }
        }

        // A <use> that points at another <use> can be chained into a drawing that takes ages to paint.
        $xpath = new DOMXPath($out);
        $xpath->registerNamespace('s', self::SVG_NS);
        foreach ($xpath->query('//s:use') ?: [] as $use) {
            if (! $use instanceof DOMElement) {
                continue;
            }
            $target = ltrim($use->getAttribute('href'), '#');
            if ($target === '') {
                continue;
            }
            $found = $xpath->query('//*[@id="'.$target.'"]');
            $node = $found !== false ? $found->item(0) : null;
            if (! $node instanceof DOMElement) {
                continue;
            }
            $inner = $xpath->query('.//s:use', $node);
            if ($node->localName === 'use' || ($inner !== false && $inner->length > 0)) {
                $this->error($use, 'a <use> may not point at an element that holds another <use>');
            }
        }
    }

    private function error(?DOMNode $node, string $message): void
    {
        if (count($this->errors) > self::MAX_ERRORS) {
            return;
        }
        if (count($this->errors) === self::MAX_ERRORS) {
            $this->errors[] = $this->label.': more errors follow, fix these first';

            return;
        }
        $line = $node?->getLineNo() ?? 0;
        $this->errors[] = $this->label.($line > 0 ? ':'.$line : '').': '.$message;
    }

    private function excerpt(string $value): string
    {
        return '"'.(mb_strlen($value) > 40 ? mb_substr($value, 0, 40).'...' : $value).'"';
    }
}
