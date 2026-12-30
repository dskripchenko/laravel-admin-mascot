<?php

declare(strict_types=1);

namespace Dskripchenko\LaravelAdminMascot\Pack;

/**
 * Checks the stylesheet of a pack against lists of what is allowed (PCK-05):
 * the selectors, the properties, the functions and the at-rules. There is no
 * parser to lean on (the package has no dependencies besides the core), so the
 * stylesheet is read here, by one small scanner that knows strings,
 * brackets and blocks.
 *
 * What is refused is refused as a whole, and the author is told where: a
 * stylesheet that is not understood is never passed on in part.
 */
final class CssValidator
{
    private const MAX_ERRORS = 50;

    private const PROPERTIES = [
        'transform', 'transform-origin', 'transform-box', 'opacity', 'fill', 'fill-opacity', 'fill-rule',
        'stroke', 'stop-color', 'stop-opacity', 'visibility', 'animation', 'transition',
    ];

    private const PROPERTY_PREFIXES = ['animation-', 'transition-', 'stroke-'];

    private const FUNCTIONS = [
        'var', 'calc', 'min', 'max', 'clamp',
        'translate', 'translatex', 'translatey', 'translatez', 'translate3d',
        'scale', 'scalex', 'scaley', 'scalez', 'scale3d',
        'rotate', 'rotatex', 'rotatey', 'rotatez', 'rotate3d',
        'skew', 'skewx', 'skewy', 'matrix', 'matrix3d', 'perspective',
        'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'oklch', 'oklab', 'lab', 'lch', 'color-mix',
        'cubic-bezier', 'steps', 'linear',
    ];

    private const ATTRIBUTES = ['data-state', 'data-modifiers', 'data-move'];

    private const PSEUDO = ['first-child', 'last-child', 'only-child', 'first-of-type', 'last-of-type'];

    private string $css = '';

    private string $label = '';

    /** @var list<string> */
    private array $errors = [];

    /**
     * @return list<string> One line per problem, `label:line: message`.
     */
    public function validate(string $source, string $label): array
    {
        $this->errors = [];
        $this->label = $label;
        $this->css = $source;

        if (! mb_check_encoding($source, 'UTF-8') || str_contains($source, "\0")) {
            $this->error(0, 'the file is not UTF-8 text');

            return $this->errors;
        }

        $this->css = $this->withoutComments($source);
        $backslash = strpos($this->css, '\\');
        if ($backslash !== false) {
            $this->error($backslash, 'CSS escapes (a backslash) are not allowed');
        }

        $this->sheet(0, strlen($this->css));

        return $this->errors;
    }

    /** Comments become blanks of the same length, so that every offset keeps its line. */
    private function withoutComments(string $source): string
    {
        $out = '';
        $n = strlen($source);
        $quote = null;

        for ($i = 0; $i < $n; $i++) {
            $c = $source[$i];
            if ($quote !== null) {
                $out .= $c;
                if ($c === $quote || $c === "\n") {
                    $quote = null;
                }

                continue;
            }
            if ($c === '"' || $c === "'") {
                $quote = $c;
                $out .= $c;

                continue;
            }
            if ($c === '/' && ($source[$i + 1] ?? '') === '*') {
                $end = strpos($source, '*/', $i + 2);
                if ($end === false) {
                    $this->error($i, 'a comment is not closed');
                    $end = $n - 2;
                }
                $out .= (string) preg_replace('/[^\n]/', ' ', substr($source, $i, $end + 2 - $i));
                $i = $end + 1;

                continue;
            }
            $out .= $c;
        }

        return $out;
    }

    private function sheet(int $from, int $to): void
    {
        $i = $from;
        while (true) {
            $i = $this->skip($i, $to);
            if ($i >= $to) {
                return;
            }
            [$prelude, $at, $stop] = $this->until($i, $to, ['{', ';', '}']);
            $text = trim($prelude);

            if ($stop === null) {
                $this->error($i, 'the stylesheet ends inside a rule: '.$this->excerpt($text));

                return;
            }
            if ($stop === '}') {
                $this->error($at, 'unexpected "}"');
                $i = $at + 1;

                continue;
            }
            if ($stop === ';') {
                $this->error($i, str_starts_with($text, '@') ? $this->atRuleMessage($text) : 'unexpected ";"');
                $i = $at + 1;

                continue;
            }

            $close = $this->block($at + 1, $to);
            if ($close === null) {
                $this->error($at, 'a block is not closed');

                return;
            }
            if (str_starts_with($text, '@')) {
                $this->atRule($text, $i, $at + 1, $close);
            } else {
                $this->selectors($text, $i);
                $this->declarations($at + 1, $close);
            }
            $i = $close + 1;
        }
    }

    private function atRule(string $text, int $at, int $open, int $close): void
    {
        if (preg_match('/^@keyframes\s+[A-Za-z_][A-Za-z0-9_-]*$/', $text) === 1) {
            $this->frames($open, $close);

            return;
        }

        $this->error($at, $this->atRuleMessage($text));
    }

    private function atRuleMessage(string $text): string
    {
        $name = preg_match('/^@([A-Za-z-]+)/', $text, $match) === 1 ? $match[1] : '';

        return 'the rule @'.$name.' is not allowed, only @keyframes';
    }

    private function frames(int $from, int $to): void
    {
        $i = $from;
        while (true) {
            $i = $this->skip($i, $to);
            if ($i >= $to) {
                return;
            }
            [$prelude, $at, $stop] = $this->until($i, $to, ['{', ';', '}']);
            if ($stop !== '{') {
                $this->error($i, 'unexpected text in @keyframes: '.$this->excerpt(trim($prelude)));

                return;
            }
            $close = $this->block($at + 1, $to);
            if ($close === null) {
                $this->error($at, 'a block is not closed');

                return;
            }
            if (preg_match('/^(?:from|to|\d+(?:\.\d+)?%)(?:\s*,\s*(?:from|to|\d+(?:\.\d+)?%))*$/', trim($prelude)) !== 1) {
                $this->error($i, 'a keyframe must be from, to or a percentage, not '.$this->excerpt(trim($prelude)));
            }
            $this->declarations($at + 1, $close);
            $i = $close + 1;
        }
    }

    private function declarations(int $from, int $to): void
    {
        $i = $from;
        while (true) {
            $i = $this->skip($i, $to);
            if ($i >= $to) {
                return;
            }
            [$text, $at, $stop] = $this->until($i, $to, [';', '{', '}']);

            if ($stop === '{') {
                $this->error($i, 'nested rules are not allowed');
                $close = $this->block($at + 1, $to);
                $i = ($close ?? $to) + 1;

                continue;
            }
            if ($stop === '}') {
                $this->error($at, 'unexpected "}"');
                $i = $at + 1;

                continue;
            }

            $this->declaration($text, $i);
            $i = $at + 1;
        }
    }

    private function declaration(string $text, int $at): void
    {
        $text = trim($text);
        if ($text === '') {
            return;
        }
        $colon = strpos($text, ':');
        if ($colon === false) {
            $this->error($at, 'a declaration needs a colon: '.$this->excerpt($text));

            return;
        }

        $name = trim(substr($text, 0, $colon));
        $value = trim(substr($text, $colon + 1));
        if (preg_match('/^(?:--[A-Za-z0-9_-]+|[a-zA-Z-]+)$/', $name) !== 1) {
            $this->error($at, 'not a property name: '.$this->excerpt($name));

            return;
        }
        if (! str_starts_with($name, '--') && ! $this->allowedProperty(strtolower($name))) {
            $this->error($at, 'the property '.$name.' is not allowed, a pack changes transform, opacity, fill, stroke, animation and transition');

            return;
        }

        $this->value($name, $value, $at);
    }

    private function allowedProperty(string $name): bool
    {
        if (in_array($name, self::PROPERTIES, true)) {
            return true;
        }
        foreach (self::PROPERTY_PREFIXES as $prefix) {
            if (str_starts_with($name, $prefix)) {
                return true;
            }
        }

        return false;
    }

    private function value(string $name, string $value, int $at): void
    {
        if ($value === '') {
            $this->error($at, $name.' has no value');

            return;
        }
        if (preg_match('/!\s*important/i', $value) === 1) {
            $this->error($at, '!important is not allowed, it would override the pause and the reduced-motion rules of the mascot');

            return;
        }
        if (strlen($value) > 512) {
            $this->error($at, 'the value of '.$name.' is too long');

            return;
        }

        $rest = (string) preg_replace('/url\(\s*#[A-Za-z_][A-Za-z0-9_-]*\s*\)/i', ' ', $value);
        if (preg_match('/url\s*\(/i', $rest) === 1) {
            $this->error($at, 'url() may only point at an element of the drawing, as url(#id)');

            return;
        }

        preg_match_all('/([a-zA-Z0-9-]+)\s*\(/', $rest, $functions);
        foreach ($functions[1] as $function) {
            if (! in_array(strtolower($function), self::FUNCTIONS, true)) {
                $this->error($at, 'the function '.$function.'() is not allowed');

                return;
            }
        }

        if (preg_match('/^[A-Za-z0-9\s.,%#()\/+*_-]*$/', $rest) !== 1) {
            $this->error($at, 'the value of '.$name.' has characters that are not allowed (quotes, colons, semicolons, brackets): '.$this->excerpt($value));
        }
    }

    private function selectors(string $text, int $at): void
    {
        foreach ($this->selectorProblems($text, 0) as $problem) {
            $this->error($at, $problem);
        }
    }

    /**
     * @return list<string>
     */
    private function selectorProblems(string $list, int $depth): array
    {
        $errors = [];
        foreach ($this->split($list) as $selector) {
            $selector = trim($selector);
            if ($selector === '') {
                $errors[] = 'an empty selector';

                continue;
            }
            $errors = [...$errors, ...$this->complexProblems($selector, $depth)];
        }

        return $errors;
    }

    /**
     * @return list<string>
     */
    private function complexProblems(string $selector, int $depth): array
    {
        $errors = [];
        $n = strlen($selector);
        $i = 0;

        while ($i < $n) {
            if (preg_match('/\G\s*[>+~]\s*|\G\s+|\G\*/', $selector, $m, 0, $i) === 1) {
                $i += strlen($m[0]);

                continue;
            }
            if (preg_match('/\G[a-zA-Z][a-zA-Z0-9]*/', $selector, $m, 0, $i) === 1) {
                if (! in_array($m[0], SvgSanitizer::ELEMENTS, true)) {
                    $errors[] = 'the element '.$m[0].' cannot be used in a selector, only the SVG elements of the pack';
                }
                $i += strlen($m[0]);

                continue;
            }
            if (preg_match('/\G\.([a-zA-Z_][a-zA-Z0-9_-]*)/', $selector, $m, 0, $i) === 1) {
                if (in_array($m[1], SvgSanitizer::RESERVED_CLASSES, true)) {
                    $errors[] = 'the class '.$m[1].' is used by the mascot\'s own interface, choose another name';
                }
                $i += strlen($m[0]);

                continue;
            }
            if (preg_match('/\G#[a-zA-Z_][a-zA-Z0-9_-]*/', $selector, $m, 0, $i) === 1) {
                $i += strlen($m[0]);

                continue;
            }
            if (preg_match('/\G\[\s*([a-zA-Z-]+)\s*(?:[~|^$*]?=\s*(?:"[^"\\\\\n]*"|\'[^\'\\\\\n]*\'|[a-zA-Z0-9_-]+))?\s*\]/', $selector, $m, 0, $i) === 1) {
                if (! in_array(strtolower($m[1]), self::ATTRIBUTES, true)) {
                    $errors[] = 'the attribute '.$m[1].' cannot be used in a selector, only '.implode(', ', self::ATTRIBUTES);
                }
                $i += strlen($m[0]);

                continue;
            }
            if (preg_match('/\G:(not|is|where)\(/', $selector, $m, 0, $i) === 1) {
                $open = $i + strlen($m[0]);
                $close = $this->matching($selector, $open);
                if ($close === null || $depth >= 1) {
                    $errors[] = $close === null ? 'a bracket is not closed in '.$this->excerpt($selector) : 'selector functions cannot be nested';
                    break;
                }
                $errors = [...$errors, ...$this->selectorProblems(substr($selector, $open, $close - $open), $depth + 1)];
                $i = $close + 1;

                continue;
            }
            if (preg_match('/\G:(?:nth-child|nth-of-type|nth-last-child|nth-last-of-type)\(\s*(?:even|odd|[+-]?\d*n?(?:\s*[+-]\s*\d+)?)\s*\)/', $selector, $m, 0, $i) === 1) {
                $i += strlen($m[0]);

                continue;
            }
            if (preg_match('/\G:([a-z-]+)(?![a-z(-])/', $selector, $m, 0, $i) === 1 && in_array($m[1], self::PSEUDO, true)) {
                $i += strlen($m[0]);

                continue;
            }

            $errors[] = 'cannot use '.$this->excerpt(substr($selector, $i)).' in a selector';
            break;
        }

        return $errors;
    }

    /**
     * @return list<string>
     */
    private function split(string $list): array
    {
        $parts = [];
        $depth = 0;
        $quote = null;
        $start = 0;
        $n = strlen($list);

        for ($i = 0; $i < $n; $i++) {
            $c = $list[$i];
            if ($quote !== null) {
                if ($c === $quote) {
                    $quote = null;
                }

                continue;
            }
            if ($c === '"' || $c === "'") {
                $quote = $c;
            } elseif ($c === '(' || $c === '[') {
                $depth++;
            } elseif ($c === ')' || $c === ']') {
                $depth = max(0, $depth - 1);
            } elseif ($c === ',' && $depth === 0) {
                $parts[] = substr($list, $start, $i - $start);
                $start = $i + 1;
            }
        }
        $parts[] = substr($list, $start);

        return $parts;
    }

    private function matching(string $text, int $from): ?int
    {
        $depth = 1;
        $quote = null;
        $n = strlen($text);

        for ($i = $from; $i < $n; $i++) {
            $c = $text[$i];
            if ($quote !== null) {
                if ($c === $quote) {
                    $quote = null;
                }

                continue;
            }
            if ($c === '"' || $c === "'") {
                $quote = $c;
            } elseif ($c === '(') {
                $depth++;
            } elseif ($c === ')' && --$depth === 0) {
                return $i;
            }
        }

        return null;
    }

    /**
     * Reads up to the first of the stop characters that stands outside strings and brackets.
     *
     * @param  list<string>  $stops
     * @return array{0: string, 1: int, 2: string|null} The text, where it stopped and on what.
     */
    private function until(int $from, int $to, array $stops): array
    {
        $depth = 0;
        $quote = null;

        for ($i = $from; $i < $to; $i++) {
            $c = $this->css[$i];
            if ($quote !== null) {
                if ($c === $quote || $c === "\n") {
                    $quote = null;
                }

                continue;
            }
            if ($c === '"' || $c === "'") {
                $quote = $c;
            } elseif ($c === '(' || $c === '[') {
                $depth++;
            } elseif ($c === ')' || $c === ']') {
                $depth = max(0, $depth - 1);
            } elseif ($depth === 0 && in_array($c, $stops, true)) {
                return [substr($this->css, $from, $i - $from), $i, $c];
            }
        }

        return [substr($this->css, $from, $to - $from), $to, null];
    }

    /** The `}` that closes the block whose body starts at `$from`. */
    private function block(int $from, int $to): ?int
    {
        $depth = 1;
        $quote = null;

        for ($i = $from; $i < $to; $i++) {
            $c = $this->css[$i];
            if ($quote !== null) {
                if ($c === $quote || $c === "\n") {
                    $quote = null;
                }

                continue;
            }
            if ($c === '"' || $c === "'") {
                $quote = $c;
            } elseif ($c === '{') {
                $depth++;
            } elseif ($c === '}' && --$depth === 0) {
                return $i;
            }
        }

        return null;
    }

    private function skip(int $i, int $to): int
    {
        while ($i < $to && ctype_space($this->css[$i])) {
            $i++;
        }

        return $i;
    }

    private function error(int $offset, string $message): void
    {
        if (count($this->errors) > self::MAX_ERRORS) {
            return;
        }
        if (count($this->errors) === self::MAX_ERRORS) {
            $this->errors[] = $this->label.': more errors follow, fix these first';

            return;
        }
        $line = substr_count($this->css, "\n", 0, min($offset, strlen($this->css))) + 1;
        $this->errors[] = $this->label.':'.$line.': '.$message;
    }

    private function excerpt(string $text): string
    {
        $text = (string) preg_replace('/\s+/', ' ', $text);

        return '"'.(mb_strlen($text) > 40 ? mb_substr($text, 0, 40).'...' : $text).'"';
    }
}
