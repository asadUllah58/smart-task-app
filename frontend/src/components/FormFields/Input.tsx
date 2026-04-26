import { useFormContext } from "react-hook-form";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  name: string;
  label: string;
  optional?: boolean;
}

export function Input({
  name,
  label,
  optional,
  className,
  ...props
}: InputProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext();

  const error = errors[name];

  return (
    <div className="space-y-1">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
        {optional && (
          <span className="text-muted-foreground"> (optional)</span>
        )}
      </label>
      <input
        id={name}
        {...register(name)}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
          error && "border-destructive",
          className
        )}
        {...props}
      />
      {error && (
        <p data-testid={`${name}-error`} className="text-xs text-destructive">{error.message as string}</p>
      )}
    </div>
  );
}
