-- kkbeamer-heading.lua — 見出しの部品の自然な幅と行の数を測る（kkbeamer-heading.sty から読む）
--
-- Copyright (c) 2026 Kosei Kawaguchi (a.k.a. KKTeX)
-- Released under the MIT License (see LICENSE.md)
-- kkbeamer v0.1.0 (2026-12-18)
--
-- 部品（小見出し・題・副題）は、欄の幅の minipage で一度組み、各行の中身の自然な幅の最大を測る。
-- その幅の minipage で組み直すので、行を組み直さずに済む（varwidth は行を \unhbox して箱に詰め直すため、
-- luatexja が和文の約物の空き（「」の後の二分など）をもう一度入れてしまう）。

local HLIST, VLIST, RULE = node.id("hlist"), node.id("vlist"), node.id("rule")
local LINE = 1                        -- hlist の subtype: 段落の行
local RUNNING = -1073741824           -- 幅の決まっていない罫線

-- 縦の並び（minipage の中身）の中で、いちばん広いものの幅
local function widest(head)
  local w = 0
  for n in node.traverse(head) do
    local x = 0
    if n.id == HLIST then
      if n.subtype == LINE then
        x = (n.head and node.dimensions(n.head) or 0) + n.shift
      else
        x = n.width + n.shift
      end
    elseif n.id == VLIST then
      x = n.width + n.shift
    elseif n.id == RULE and n.width ~= RUNNING then
      x = n.width
    end
    if x > w then w = x end
  end
  return w
end

-- 箱の番号を受け取り、中の minipage（vlist）の自然な幅を sp で返す。中身が空なら 0
local function natural_width(boxnum)
  local b = tex.box[boxnum]
  if not b then return 0 end
  local w = 0
  for n in node.traverse(b.head) do
    if n.id == VLIST then
      local x = widest(n.head)
      if x > w then w = x end
    end
  end
  return w
end

-- 箱の番号を受け取り、中の minipage（vlist）の段落の行の数を返す（balance が使う）
local function line_count(boxnum)
  local b = tex.box[boxnum]
  if not b then return 0 end
  local c = 0
  for n in node.traverse(b.head) do
    if n.id == VLIST then
      for m in node.traverse(n.head) do
        if m.id == HLIST and m.subtype == LINE then c = c + 1 end
      end
    end
  end
  return c
end

kkbeamer = kkbeamer or {}
kkbeamer.heading = { natural_width = natural_width, line_count = line_count }
return kkbeamer.heading
