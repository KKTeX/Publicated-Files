-- kkbeamer-code.lua — コードの箱の行の書き換え、色分けの組の出し入れ、行の印とはみ出しの検査
--
-- Copyright (c) 2026 Kosei Kawaguchi (a.k.a. KKTeX)
-- Released under the MIT License (see LICENSE.md)
-- kkbeamer v0.1.0 (2026-12-18)
--
-- \kkbNewCodeBox で登録した環境について、ファイルを読み込む段階で
--   \begin{<名前>}[...]  →  \begin{<名前>}[...]\KKcodeS（[...] に numbers があれば \KKcodeS+）
--   \end{<名前>}         →  \KKcodeE\end{<名前>}
-- と書き換える。KKluaverb の読み込み（process_input_buffer）より前に走らせる。
-- process_input_buffer は前の関数の戻り値を次へ渡すので、書き換えない行もそのまま返す（nil を返さない）。

kkbeamer = kkbeamer or {}
local code = { envs = {}, open = nil, stack = {} }
kkbeamer.code = code

function code.register(name) code.envs[name] = true end

local function esc(s) return (s:gsub("(%W)", "%%%1")) end

function code.rewrite(line)
  if code.open then
    if line:match("^%s*\\end{" .. esc(code.open) .. "}%s*$") then
      code.open = nil
      return (line:gsub("^(%s*)", "%1\\KKcodeE", 1))
    end
    return line
  end
  local name, rest = line:match("^%s*\\begin{([%w%*%-]+)}(.*)$")
  if name and code.envs[name] then
    local opts = rest:match("^%s*(%b[])%s*$")
    if opts or rest:match("^%s*$") then
      code.open = name
      local plus = (opts and opts:find("%f[%w]numbers%f[%W]")) and "+" or ""
      return (line:gsub("%s*$", "")) .. "\\KKcodeS" .. plus
    end
  end
  return line
end

luatexbase.add_to_callback("process_input_buffer", code.rewrite, "kkbeamer.code")
luatexbase.declare_callback_rule("process_input_buffer",
  "kkbeamer.code", "before", "kkluaverb_scanner_for_verb")

-- 箱の中だけ色分けの組を替える（箱を出たら元に戻す）
function code.push(name)
  table.insert(code.stack, KKLuaVerb.active_map or false)
  if name == "none" or name == "" then
    KKLuaVerb.active_map = nil
  elseif KKLuaVerb.presets[name] then
    KKLuaVerb.active_map = KKLuaVerb.presets[name]
  else
    -- 文書の中では @ が文字でないので、@ を文字とする catcode の表で読ませる
    tex.sprint(luatexbase.registernumber("catcodetable@atletter"), "\\kkbeamer@codeunknown{" .. name .. "}")
    KKLuaVerb.active_map = nil
  end
end

function code.pop()
  local m = table.remove(code.stack)
  KKLuaVerb.active_map = m or nil
end

-- 行の印とはみ出しの検査
--   箱の中の段落を閉じた直後（after upper）に、今の縦の並びを調べる。
--   コードの1行は、末尾に fil 以上の伸びのグルー（KKluaverb の \hfill・\hspace*{\fill}）を持つ行の箱で終わる
--   （KKluaverb の折り返しで1行が2つの箱になっても数え違えない）。
--   行の間の強制改行（\penalty-10000）を持つ箱も行の終わりとみなす。行が箱の幅を超えると、TeX は \hfill の
--   所で折ってそのグルーを捨て、強制改行だけが次の行の箱に残るため（数えないと、以降の行番号が1つずれる）。
--   印は行の箱の頭に「左へ戻すカーン・色の罫の箱・戻すカーン」を差し込む（幅 0 なので字の位置は変わらない）。
--   検査用に、最後に調べた箱の結果を code.last に残す（lines = コードの行数、marked = 印を付けた行の箱ごとの
--   コードの行番号、boxes = 行の箱の数、overflow = はみ出した行の番号と pt、geom = 最初の印の戻り x と幅（sp））。
local HLIST, VLIST, GLUE, KERN, RULE, PENALTY =
  node.id("hlist"), node.id("vlist"), node.id("glue"), node.id("kern"), node.id("rule"), node.id("penalty")
local marks = {}
code.last = { lines = 0, marked = {}, overflow = {} }

local function ends_code_line(line)
  for g in node.traverse(line.head) do
    -- stretch_order: 0 有限、1 fi、2 fil、3 fill、4 filll
    if g.id == GLUE and g.stretch_order >= 2 and g.stretch > 0 then return true end
    if g.id == PENALTY and g.penalty <= -10000 then return true end
  end
  return false
end

function code.lines_begin()
  for _, m in ipairs(marks) do node.flush_node(m.box) end
  marks = {}
end

function code.lines_mark(a, b, boxnum)
  local box = tex.box[boxnum]
  if box then table.insert(marks, { from = math.min(a, b), to = math.max(a, b), box = node.copy(box) }) end
end

-- x: 行の箱の左端から印の左端までの戻り（sp）、trim: 範囲の上下の端で詰める量（sp）
local serial = 0
local function literal(data)
  local n = node.new("whatsit","pdf_literal")
  n.mode, n.data = 1, data
  return n
end

-- Keep source code out of PDF names. Matching lines have the same glyph hash.
local function identify(head, hash)
  for n in node.traverse(head) do
    if n.id == node.id("glyph") then
      hash = (hash * 65599 + n.char) % 2147483647
    elseif n.id == HLIST and n.head then hash = identify(n.head, hash) end
  end
  return hash
end

local function animate_lines(lines, focus, morph)
  if focus == "" and morph == "" then return end
  focus = focus:gsub("%s",""):gsub("|",".")
  if #focus > 80 or focus:find("[^%d%.%-]") or #morph > 36 or morph:find("[^%w_%-]") then
    tex.error("Invalid focus lines or morph code")
    return
  end
  serial = serial + 1
  local occurrences = {}
  for i, l in ipairs(lines) do
    local line = l.node
    local hash = identify(line.head,1)
    occurrences[hash] = (occurrences[hash] or 0) + 1
    local id = morph == "" and "" or ("code." .. morph .. "." .. hash .. "." .. occurrences[hash])
    local tag = "/KKB1:code:" .. serial .. ":" .. i .. ":" .. l.code .. ":" .. id .. " <<>> BDC"
    if focus ~= "" then tag = tag .. " /KKB1:focus:" .. focus .. " <<>> BDC EMC" end
    line.head = node.insert_before(line.head, line.head, literal(tag))
    line.head = node.insert_after(line.head, node.tail(line.head), literal("EMC"))
  end
end

function code.lines_end(x, trim, focus, morph)
  local nest = tex.nest[tex.nest.ptr]
  local lines, codeno, pos = {}, 1, 0
  local last = { lines = 0, marked = {}, overflow = {} }
  local n = nest.head
  while n do
    if n.id == HLIST and n.subtype == 1 then
      pos = pos + n.height
      table.insert(lines, { node = n, code = codeno, y = pos })
      pos = pos + n.depth
      local w = node.dimensions(n.glue_set, n.glue_sign, n.glue_order, n.head)
      if w > n.width + 32768 then
        local over = (w - n.width) / 65536
        table.insert(last.overflow, { line = codeno, pt = over })
        tex.sprint("\\PackageWarning{kkbeamer-code}{コードの " .. codeno .. " 行目が箱の幅を "
          .. string.format("%.1f", over) .. "pt はみ出しています。"
          .. "code font を小さくするか、行を分けてください}")
      end
      last.lines = codeno
      if ends_code_line(n) then codeno = codeno + 1 end
    elseif n.id == GLUE or n.id == KERN then
      pos = pos + n.width
    elseif n.id == HLIST or n.id == VLIST or n.id == RULE then
      pos = pos + n.height + n.depth
    end
    n = n.next
  end
  if marks[1] then last.geom = { x = x, width = marks[1].box.width } end
  for _, m in ipairs(marks) do
    for i, l in ipairs(lines) do
      if l.code >= m.from and l.code <= m.to then
        local before, after = lines[i - 1], lines[i + 1]
        -- 印は行の間を埋める（上 7 割は行の高さの側、下 3 割は深さの側）
        local gap = (after and (after.y - l.y)) or (before and (l.y - before.y)) or (l.node.height + l.node.depth)
        local h = math.floor(gap * 0.7 + 0.5)
        local d = gap - h
        if not (before and before.code >= m.from and before.code <= m.to) then h = h - trim end
        if not (after and after.code >= m.from and after.code <= m.to) then d = d - trim end
        local box = node.copy(m.box)
        box.height, box.depth = h, d
        local k1, k2 = node.new(KERN, 1), node.new(KERN, 1)
        k1.kern, k2.kern = -x, x - box.width
        k1.next, box.prev, box.next, k2.prev = box, k1, k2, box
        k2.next = l.node.head
        if l.node.head then l.node.head.prev = k2 end
        l.node.head = k1
        table.insert(last.marked, l.code)
      end
    end
    node.flush_node(m.box)
  end
  marks = {}
  animate_lines(lines,focus or "",morph or "")
  last.boxes = #lines
  code.last = last
end

-- 既定で用意する色分けの組
--   tex       LaTeX の命令と環境名（公式サイトの記事の pre に倣い、関数は青、キーワードは紫、注釈は灰）
KKLuaVerb.set_preset("tex", {
  map = {
    codekeyword = { "\\begin", "\\end", "\\documentclass", "\\usepackage", "\\newcommand",
                    "\\NewDocumentCommand", "\\RequirePackage" },
    codefunction = { "\\kkbeamersetup", "\\kkbNewBox", "\\kkbNewCodeBox", "\\kkbNewHeadingStyle",
                     "\\setbeamertemplate", "\\tcbset" },
  },
  options = { comment_char = "%", comment_color = "muted", word_components = "[A-Za-z0-9_\\@]" },
})
--   shell     端末の入力。プロンプトの記号だけ codeprompt（look が決めなければ accent）
KKLuaVerb.set_preset("shell", {
  map = { codeprompt = { ">", "$", "❯", "✻" } },
  options = { comment_char = "#", comment_color = "termtext" },
})

return code
