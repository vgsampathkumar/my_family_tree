import { Handle, Position } from "@xyflow/react";
import type { Union } from "../graphTypes";

export function UnionNode(_props: { data: { union: Union } }) {
  return (
    <div
      title="Union / marriage"
      style={{
        width: 18,
        height: 18,
        borderRadius: "50%",
        background: "#fff",
        border: "2px solid #555",
      }}
    >
      <Handle type="target" position={Position.Top} style={{ visibility: "hidden" }} />
      <Handle type="source" position={Position.Bottom} style={{ visibility: "hidden" }} />
    </div>
  );
}
