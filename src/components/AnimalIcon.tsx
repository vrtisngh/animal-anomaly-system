import {
  Bird,
  Bug,
  Cat,
  Dog,
  Fish,
  PawPrint,
  Rabbit,
  Squirrel,
  Turtle,
} from 'lucide-react';

interface AnimalIconProps {
  animalType: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

function BatSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 10c-.6-2-1.8-3-2-3l-.5 2.2c-1.8-.4-4.2-2.2-6.5-3.2.8 2.2.8 4.4-.5 6.5 1.8-.2 3 .6 3.5 1.8 1.5-.8 2.7-.4 3.5.8L12 17l2.5-1.9c.8-1.2 2-1.6 3.5-.8.5-1.2 1.7-2 3.5-1.8-1.3-2.1-1.3-4.3-.5-6.5-2.3 1-4.7 2.8-6.5 3.2L14 7c-.2 0-1.4 1-2 3Z" />
    </svg>
  );
}

interface AnimalVisual {
  bg: string;
  fg: string;
  kind:
    | 'dog'
    | 'cat'
    | 'bird'
    | 'squirrel'
    | 'turtle'
    | 'rabbit'
    | 'bat'
    | 'fish'
    | 'bug'
    | 'paw';
}

function getAnimalVisual(rawType: string): AnimalVisual {
  const key = rawType.trim().toLowerCase();

  if (key.includes('dog') || key.includes('puppy') || key.includes('fox')) {
    return { bg: '#faead1', fg: '#9c5a13', kind: 'dog' };
  }
  if (key.includes('cat') || key.includes('kitten')) {
    return { bg: '#fbe6df', fg: '#b84930', kind: 'cat' };
  }
  if (
    key.includes('bird') ||
    key.includes('pigeon') ||
    key.includes('heron') ||
    key.includes('egret') ||
    key.includes('owl') ||
    key.includes('duck') ||
    key.includes('sparrow')
  ) {
    return { bg: '#e0edf4', fg: '#23648a', kind: 'bird' };
  }
  if (key.includes('squirrel') || key.includes('chipmunk')) {
    return { bg: '#f5e6d8', fg: '#8f4d22', kind: 'squirrel' };
  }
  if (key.includes('turtle') || key.includes('tortoise') || key.includes('frog')) {
    return { bg: '#e2efe7', fg: '#1c5a40', kind: 'turtle' };
  }
  if (key.includes('rabbit') || key.includes('bunny') || key.includes('hare')) {
    return { bg: '#f2e8f2', fg: '#6f4273', kind: 'rabbit' };
  }
  if (key.includes('bat')) {
    return { bg: '#eae6de', fg: '#433e36', kind: 'bat' };
  }
  if (key.includes('fish')) {
    return { bg: '#e0eff0', fg: '#1e696d', kind: 'fish' };
  }
  if (key.includes('insect') || key.includes('bee') || key.includes('bug')) {
    return { bg: '#f5eed5', fg: '#7c6210', kind: 'bug' };
  }
  return { bg: '#e5efe9', fg: '#1c4a38', kind: 'paw' };
}

const SIZE_CLASSES = {
  xs: { box: 'h-7 w-7 rounded-xl', icon: 'h-3.5 w-3.5' },
  sm: { box: 'h-9 w-9 rounded-xl', icon: 'h-4.5 w-4.5' },
  md: { box: 'h-11 w-11 rounded-2xl', icon: 'h-5 w-5' },
  lg: { box: 'h-14 w-14 rounded-2xl', icon: 'h-7 w-7' },
};

export function AnimalIcon({
  animalType,
  size = 'md',
  className = '',
}: AnimalIconProps) {
  const visual = getAnimalVisual(animalType);
  const sizing = SIZE_CLASSES[size];

  const renderGlyph = () => {
    switch (visual.kind) {
      case 'dog':
        return <Dog className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />;
      case 'cat':
        return <Cat className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />;
      case 'bird':
        return <Bird className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />;
      case 'squirrel':
        return (
          <Squirrel className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />
        );
      case 'turtle':
        return (
          <Turtle className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />
        );
      case 'rabbit':
        return (
          <Rabbit className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />
        );
      case 'bat':
        return <BatSvg className={sizing.icon} />;
      case 'fish':
        return <Fish className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />;
      case 'bug':
        return <Bug className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />;
      default:
        return (
          <PawPrint className={sizing.icon} strokeWidth={2.1} aria-hidden="true" />
        );
    }
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${sizing.box} ${className}`}
      style={{ backgroundColor: visual.bg, color: visual.fg }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
}
