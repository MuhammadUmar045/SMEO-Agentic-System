import React, { useEffect } from 'react';
import { animate, useMotionValue, useTransform } from 'framer-motion';

export default function AnimatedNumber({ value, format = (v) => v.toLocaleString(), duration = 0.8 }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (latest) => Math.round(latest));
  const text = useTransform(rounded, (latest) => format(latest));

  useEffect(() => {
    const controls = animate(mv, Number(value || 0), {
      duration,
      ease: 'easeInOut',
    });
    return controls.stop;
  }, [duration, mv, value]);

  return <span>{text.get()}</span>;
}
