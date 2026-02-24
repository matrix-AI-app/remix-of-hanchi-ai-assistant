import { Button } from "./ui/button";
import { ArrowRight } from "lucide-react";

interface SmartReplySuggestionsProps {
  lastMessage: string;
  messageType: 'code' | 'text' | 'list' | 'table' | 'explanation';
  onSuggestionClick: (suggestion: string) => void;
}

export const SmartReplySuggestions = ({
  lastMessage,
  messageType,
  onSuggestionClick,
}: SmartReplySuggestionsProps) => {
  const getSuggestions = (): string[] => {
    switch (messageType) {
      case 'code':
        return [
          "Explain this code step by step",
          "Add comments to make it clearer",
          "Show me how to use this",
          "Can you simplify this?"
        ];
      case 'list':
        return [
          "Give me more details on the first option",
          "Which one do you recommend?",
          "Explain the differences",
          "Give practical examples"
        ];
      case 'explanation':
        return [
          "Give me a simple example",
          "Make it shorter",
          "Tell me more",
          "Explain differently"
        ];
      case 'table':
        return [
          "Which option is best for me?",
          "Explain the pros and cons",
          "Give more details",
          "Compare in simple terms"
        ];
      default:
        return [
          "Tell me more about this",
          "Make it shorter",
          "Give me an example",
          "Explain it differently"
        ];
    }
  };

  const suggestions = getSuggestions().slice(0, 4);

  return (
    <div className="flex flex-wrap gap-2 mt-3 mb-2">
      {suggestions.map((suggestion, index) => (
        <Button
          key={index}
          variant="outline"
          size="sm"
          className="text-xs h-7 rounded-full hover:bg-accent transition-all gap-1"
          onClick={() => onSuggestionClick(suggestion)}
        >
          {suggestion}
          <ArrowRight size={10} className="text-muted-foreground" />
        </Button>
      ))}
    </div>
  );
};
