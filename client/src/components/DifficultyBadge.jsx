import React from 'react';

export default function DifficultyBadge({ difficulty }) {
  const classMap = {
    Easy: 'badge-easy',
    Medium: 'badge-medium',
    Hard: 'badge-hard',
  };
  return <span className={classMap[difficulty] || 'badge-easy'}>{difficulty}</span>;
}
