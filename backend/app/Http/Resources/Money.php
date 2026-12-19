<?php

namespace App\Http\Resources;

final class Money
{
    /** millimes → dinars (17500 → 17.5), le format que le frontend attend. */
    public static function dt(int $millimes): int|float
    {
        return $millimes % 1000 === 0 ? intdiv($millimes, 1000) : $millimes / 1000;
    }

    /** dinars → millimes (17.5 → 17500) */
    public static function millimes(int|float|string $dt): int
    {
        return (int) round(((float) $dt) * 1000);
    }
}
