<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'unit_price' => 'integer',
            'quantity' => 'integer',
            'line_total' => 'integer',
            'extras' => 'array',
            'removed' => 'array',
        ];
    }

    /** "+ Fromage en plus · Sans pickles" (même format que le frontend). */
    public function optionsLabel(): string
    {
        $parts = [];
        foreach ($this->extras ?? [] as $extra) {
            $parts[] = '+ '.$extra['label'];
        }
        foreach ($this->removed ?? [] as $removed) {
            $parts[] = 'Sans '.mb_strtolower($removed);
        }

        return implode(' · ', $parts);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function dish(): BelongsTo
    {
        return $this->belongsTo(Dish::class);
    }
}
