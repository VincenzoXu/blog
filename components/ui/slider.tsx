"use client";
import { Slider as SliderPrimitive } from "@base-ui/react/slider";

export function Slider({
  label,
  min = 0,
  max = 100,
  value,
  onValueChange,
}: {
  label: string;
  min?: number;
  max?: number;
  value: number;
  onValueChange: (value: number) => void;
}) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className="min-w-0 flex-1"
      min={min}
      max={max}
      value={value}
      onValueChange={onValueChange}
      thumbAlignment="edge"
    >
      <SliderPrimitive.Control className="relative flex h-9 w-full cursor-pointer touch-none items-center select-none">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative h-1.5 grow overflow-hidden rounded-full bg-line"
        >
          <SliderPrimitive.Indicator data-slot="slider-range" className="h-full bg-accent" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          getAriaLabel={() => label}
          className="block size-4 rounded-full border-2 border-accent bg-paper shadow-sm after:absolute after:-inset-2 hover:ring-4 hover:ring-accent/15 focus-within:ring-4 focus-within:ring-accent/25"
        />
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}
