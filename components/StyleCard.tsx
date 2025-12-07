import React from 'react';
import { CardStyle } from '../types';
import { Check } from 'lucide-react';

interface StyleCardProps {
  id: CardStyle;
  selected: boolean;
  onSelect: (id: CardStyle) => void;
  title: string;
  subtitle: string;
  description: string;
  gradient: string;
  emoji: string;
}

export const StyleCard: React.FC<StyleCardProps> = ({
  id,
  selected,
  onSelect,
  title,
  subtitle,
  description,
  gradient,
  emoji,
}) => {
  return (
    <div
      onClick={() => onSelect(id)}
      className={`relative flex-1 p-5 rounded-2xl cursor-pointer transition-all duration-300 border ${
        selected
          ? 'border-purple-500 shadow-lg scale-[1.02] bg-white ring-2 ring-purple-100'
          : 'border-gray-100 bg-white/60 hover:bg-white hover:shadow-md hover:-translate-y-1'
      }`}
    >
      {selected && (
        <div className="absolute top-3 right-3 w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white">
          <Check size={14} strokeWidth={3} />
        </div>
      )}
      <div className="text-3xl mb-3">{emoji}</div>
      <h3 className="font-bold text-gray-900">{title}</h3>
      <p className="text-xs text-purple-600 font-medium mb-1 font-urdu">{subtitle}</p>
      <p className="text-xs text-gray-500 leading-relaxed">{description}</p>
      <div className={`h-2 w-full rounded-full mt-4 ${gradient}`} />
    </div>
  );
};
