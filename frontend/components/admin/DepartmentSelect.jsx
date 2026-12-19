"use client";

import { useMemo, useState } from "react";
import { Input, Select } from "@/components/admin/ui";

const DEFAULT_DEPARTMENTS = [
  "General",
  "Administration",
  "Content",
  "Design",
  "Development",
  "Digital Marketing",
  "Finance",
  "Human Resources",
  "Operations",
  "Sales",
  "Support",
];

const NEW_DEPARTMENT = "__new_department__";

export default function DepartmentSelect({
  value,
  onChange,
  departments = [],
  required = false,
}) {
  const [addingNew, setAddingNew] = useState(false);
  const options = useMemo(() => {
    const seen = new Set();
    return [...DEFAULT_DEPARTMENTS, ...departments, value]
      .map((item) => String(item || "").trim())
      .filter((item) => {
        const key = item.toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [departments, value]);

  const selectValue = addingNew ? NEW_DEPARTMENT : value || "";

  return (
    <div className="space-y-2">
      <Select
        value={selectValue}
        required={required && !addingNew}
        onChange={(event) => {
          if (event.target.value === NEW_DEPARTMENT) {
            setAddingNew(true);
            onChange("");
            return;
          }
          setAddingNew(false);
          onChange(event.target.value);
        }}
      >
        <option value="">Select department</option>
        {options.map((department) => (
          <option key={department.toLowerCase()} value={department}>
            {department}
          </option>
        ))}
        <option value={NEW_DEPARTMENT}>+ Add new department</option>
      </Select>
      {addingNew ? (
        <Input
          autoFocus
          required={required}
          value={value}
          maxLength={80}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Enter new department name"
        />
      ) : null}
      <p className="text-[11px] text-[#5C6865]">
        Choose an existing department or add a new one.
      </p>
    </div>
  );
}