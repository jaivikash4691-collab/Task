import { useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import useMeasure from 'react-use-measure';

const TRANSITION = {
  type: 'spring',
  stiffness: 280,
  damping: 22,
  mass: 0.3,
};

function Digit({ value, place }) {
  const valueRoundedToPlace = Math.floor(value / place) % 10;
  const mv = useMotionValue(valueRoundedToPlace);
  const animatedValue = useSpring(mv, TRANSITION);

  useEffect(() => {
    mv.set(valueRoundedToPlace);
  }, [mv, valueRoundedToPlace]);

  return (
    <div className="relative inline-block w-[1ch] overflow-hidden leading-none tabular-nums">
      <div className="invisible">0</div>
      {Array.from({ length: 10 }, (_, i) => (
        <DigitNumber key={i} mv={animatedValue} number={i} />
      ))}
    </div>
  );
}

function DigitNumber({ mv, number }) {
  const [ref, bounds] = useMeasure();

  const y = useTransform(mv, (latest) => {
    if (!bounds.height) return 0;
    const placeValue = latest % 10;
    const offset = (10 + number - placeValue) % 10;
    let memo = offset * bounds.height;
    if (offset > 5) memo -= 10 * bounds.height;
    return memo;
  });

  if (!bounds.height) {
    return (
      <span ref={ref} className="invisible absolute">
        {number}
      </span>
    );
  }

  return (
    <motion.span
      style={{ y }}
      className="absolute inset-0 flex items-center justify-center"
      ref={ref}
    >
      {number}
    </motion.span>
  );
}

export function SlidingNumber({ value, padStart = false, decimalSeparator = '.' }) {
  const numericVal = Number.isFinite(Number(value)) ? Number(value) : 0;
  const absValue = Math.abs(numericVal);
  const [integerPart, decimalPart] = absValue.toString().split('.');
  const integerValue = parseInt(integerPart, 10) || 0;
  const paddedInteger = padStart && integerValue < 10 ? `0${integerPart}` : integerPart;
  const integerDigits = paddedInteger.split('');
  const integerPlaces = integerDigits.map((_, i) => Math.pow(10, integerDigits.length - i - 1));

  return (
    <div className="inline-flex items-center">
      {numericVal < 0 && '-'}
      {integerDigits.map((_, index) => (
        <Digit
          key={`pos-${integerPlaces[index]}`}
          value={integerValue}
          place={integerPlaces[index]}
        />
      ))}
      {decimalPart && (
        <>
          <span>{decimalSeparator}</span>
          {decimalPart.split('').map((_, index) => (
            <Digit
              key={`decimal-${index}`}
              value={parseInt(decimalPart, 10) || 0}
              place={Math.pow(10, decimalPart.length - index - 1)}
            />
          ))}
        </>
      )}
    </div>
  );
}
