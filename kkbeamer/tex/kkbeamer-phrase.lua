-- kkbeamer-phrase.lua — 和文を文節の切れ目でだけ改行させる
--
-- Copyright (c) 2026 Kosei Kawaguchi (a.k.a. KKTeX)
-- Released under the MIT License (see LICENSE.md)
-- kkbeamer v0.1.0 (2026-12-18)
--
-- 属性 kkbeamer@phrase が付いた段落で、文節の途中にある改行の候補を消す
-- （pre_linebreak_filter で、LuaTeX-ja が字の間に入れたグルーの前に \penalty10000 を置く）。
-- 文節は字の種類の切り替わりで推定する（辞書は使わない）。
--   ・ひらがな・閉じ括弧・句読点・長音の前では切らない（「見出しは」「テンプレートにする」をまとめる）
--   ・漢字・カタカナ・英数字が続く間は切らない（「公式ベンチマーク」「AI時代」）
--   ・ひらがなや句読点の後に漢字・カタカナ・英数字・開き括弧が来たところで切ってよい
--   ・接頭の「お」「ご」は後ろの語に付ける（「最新の|お知らせ」）
--   ・漢字＋送り仮名1字（い段・え段）＋漢字は1語として切らない（複合動詞「差し替える」「送り出す」
--     「重ね描き」、「読み方」「入れ子」）。助詞になる「に」「で」「へ」「て」は除く（「公式に|書く」）
--   ・欧文の語と後ろの助詞の間の空白では切らない（「kkbeamer の」）
-- 欧文どうしの間は TeX の通常の改行に任せる。

local M = {}

local GLYPH = node.id("glyph")
local GLUE = node.id("glue")
local PENALTY = node.id("penalty")
local KERN = node.id("kern")
local RULE = node.id("rule")
local HLIST = node.id("hlist")
local VLIST = node.id("vlist")

local attr = luatexbase.registernumber("kkbeamer@phrase")

local OPEN = {}
for _, c in utf8.codes("「『（［｛〈《【〔“‘([{") do OPEN[c] = true end
-- 閉じ括弧・句読点（前で切らない、後ろは約物として扱う）
local CLOSE = {}
for _, c in utf8.codes("」』）］｝〉》】〕”’)]}、。，．・：；？！〜…‥,.:;?!") do CLOSE[c] = true end
-- 前で切らない字（小書きの仮名・長音・繰り返し記号）。字の種類は仮名のまま
local NOHEAD = {}
for _, c in utf8.codes("ーぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ々ゝゞヽヾ") do NOHEAD[c] = true end
local PUNCT = {}
for _, c in utf8.codes("、。，．・：；？！…‥") do PUNCT[c] = true end
-- 漢字の後ろで送り仮名になる字（動詞の連用形・形容詞などの語尾。い段・え段）
local OKURI = {}
for _, c in utf8.codes("いきぎしじちぢひびぴみりえけげせぜねべぺめれ") do OKURI[c] = true end

-- 字の種類: H ひらがな / K 漢字 / T カタカナ / A 英数字 / O 開き括弧 / C 閉じ括弧・約物 / X その他
local function class(c)
  if OPEN[c] then return "O" end
  if CLOSE[c] or PUNCT[c] then return "C" end
  if c >= 0x3041 and c <= 0x309F then return "H" end
  if (c >= 0x30A0 and c <= 0x30FF) or (c >= 0x31F0 and c <= 0x31FF) or (c >= 0xFF66 and c <= 0xFF9F) then return "T" end
  if (c >= 0x4E00 and c <= 0x9FFF) or (c >= 0x3400 and c <= 0x4DBF) or c == 0x3005 or c == 0x3006
     or (c >= 0xF900 and c <= 0xFAFF) or (c >= 0x20000 and c <= 0x2FFFF) then return "K" end
  if (c >= 0x30 and c <= 0x39) or (c >= 0x41 and c <= 0x5A) or (c >= 0x61 and c <= 0x7A)
     or (c >= 0xFF10 and c <= 0xFF19) or (c >= 0xFF21 and c <= 0xFF3A) or (c >= 0xFF41 and c <= 0xFF5A) then return "A" end
  return "X"
end

local function japanese(cl, c)
  return cl == "H" or cl == "K" or cl == "T" or ((cl == "O" or cl == "C") and c > 0x2FFF)
end

local CONTENT = { K = true, T = true, A = true }

-- c1 と c2 の間で切ってよいか（c0 は c1 の前の字、なければ nil）
local function breakable(c0, c1, c2, spaced)
  local k1, k2 = class(c1), class(c2)
  if not (japanese(k1, c1) or japanese(k2, c2)) then return nil end   -- 欧文どうしは触らない
  if k2 == "H" or k2 == "C" or NOHEAD[c2] then return false end
  if k1 == "O" then return false end
  if k2 == "O" then return true end
  if CONTENT[k1] and CONTENT[k2] then return spaced and nil or false end
  -- 漢字＋送り仮名1字＋漢字（「差し|替える」「送り|出す」）は1語
  if k1 == "H" and k2 == "K" and OKURI[c1] and c0 and class(c0) == "K" then return false end
  if (k1 == "H" or k1 == "C") and CONTENT[k2] then
    -- 接頭の「お」「ご」: 前がひらがな・約物・先頭なら、お/ご の前で切り、ここでは切らない
    if (c1 == 0x304A or c1 == 0x3054) and (c0 == nil or class(c0) == "H" or class(c0) == "C") then
      return false
    end
    return true
  end
  return nil
end

local function forbid(first, last)
  -- first と last の間（両端を含まない）の改行の候補を消す
  local n = first.next
  local need = n and n.id == GLUE
  while n and n ~= last do
    if n.id == PENALTY then n.penalty = 10000; need = false end
    n = n.next
  end
  if need then
    local p = node.new(PENALTY)
    p.penalty = 10000
    node.insert_after(first, first, p)
  end
end

local function process(head)
  -- 段落の中の字を順に集める（入れ子の箱の中は見ない）
  -- LuaTeX-ja は字幅が JFM と合わない字（原ノ味明朝の「公」など）を箱に入れて置くので、
  -- 字が1つだけの箱はその字として扱う
  local glyphs = {}
  for n in node.traverse(head) do
    if n.id == GLYPH and node.has_attribute(n, attr) then
      glyphs[#glyphs + 1] = { n = n, char = n.char, font = n.font }
    elseif n.id == HLIST and n.head then
      local only, count = nil, 0
      for m in node.traverse(n.head) do
        if m.id == GLYPH then only = m; count = count + 1
        elseif m.id ~= KERN and m.id ~= GLUE and m.id ~= PENALTY and not (m.id == RULE and m.width == 0) then count = 2 end
      end
      if count == 1 and node.has_attribute(only, attr) then
        glyphs[#glyphs + 1] = { n = n, char = only.char, font = only.font }
      end
    end
  end
  for i = 1, #glyphs - 1 do
    local i1, i2 = glyphs[i], glyphs[i + 1]
    local g1, g2 = i1.n, i2.n
    -- 間に見える物（幅のある箱・罫線、数式など）が無いときだけ扱う。
    -- LuaTeX-ja は字の間にグルー（和文間・和欧文間の空き）と大きさ 0 の罫線を入れる
    local spaced, direct = false, true
    local n = g1.next
    while n and n ~= g2 do
      local id = n.id
      if id == GLUE then
        if n.subtype == 13 or n.subtype == 14 or (n.subtype == 0 and n.width > 0.2 * (i1.font and font.getfont(i1.font) and font.getfont(i1.font).size or 655360)) then
          spaced = true
        end
      elseif id == HLIST or id == VLIST or id == RULE then
        if n.width ~= 0 and id ~= RULE then direct = false end
        if id == RULE and n.width > 0 then direct = false end
      elseif id ~= PENALTY and id ~= KERN and id ~= node.id("whatsit") and id ~= node.id("dir") then
        direct = false
      end
      n = n.next
    end
    if direct then
      local c0 = glyphs[i - 1] and glyphs[i - 1].char or nil
      local ok = breakable(c0, i1.char, i2.char, spaced)
      if ok == false then forbid(g1, g2) end
      -- 接頭の「お」「ご」の前は切ってよい（上で後ろを禁じた分の受け皿）。既定の改行に任せる
    end
  end
  return head
end

function M.filter(head, groupcode)
  for n in node.traverse_id(GLYPH, head) do
    if node.has_attribute(n, attr) then return process(head) end
  end
  return head
end

luatexbase.add_to_callback("pre_linebreak_filter", M.filter, "kkbeamer.phrase")

kkbeamer = kkbeamer or {}
kkbeamer.phrase = M
return M
