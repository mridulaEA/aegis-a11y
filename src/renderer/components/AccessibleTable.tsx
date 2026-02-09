import React from "react";
import type { A2UIComponent } from "../../types";

interface Props {
  component: A2UIComponent;
}

/**
 * Accessible data table with:
 * - caption for table description
 * - scope attributes on header cells
 * - aria-label fallback
 * - Proper th/td semantics
 */
export const AccessibleTable: React.FC<Props> = ({ component }) => {
  const headers = (component.headers as string[]) || [];
  const rows = (component.rows as Array<Record<string, unknown>>) || [];
  const caption = (component.caption as string) || component["aria-label"];

  return (
    <table
      id={component.id}
      aria-label={component["aria-label"]}
      className="aegis-table"
    >
      {caption && <caption>{caption}</caption>}
      {headers.length > 0 && (
        <thead>
          <tr>
            {headers.map((header, i) => (
              <th key={i} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map((row, rowIdx) => (
          <tr key={rowIdx}>
            {headers.map((header, colIdx) => (
              <td key={colIdx}>{String(row[header] ?? "")}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
