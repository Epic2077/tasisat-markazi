import { Search } from "lucide-react";
import { Field, FieldLabel } from "../ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../ui/input-group";

interface SearchBoxProps {
  className?: string;
  icon?: React.ReactNode;
  label?: string;
  placeholder?: string;
  width?: string;
}

export default function SearchBox({
  className,
  icon,
  label,
  placeholder,
  width,
}: SearchBoxProps) {
  return (
    <Field style={{ width: width ? width : "100%" }}>
      {label && <FieldLabel>{label}</FieldLabel>}

      <InputGroup className={className}>
        <InputGroupInput placeholder={placeholder ? placeholder : "جستجو..."} />
        <InputGroupAddon align="inline-end">
          {icon ? icon : <Search />}
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}
