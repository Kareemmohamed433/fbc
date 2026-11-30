"""
Arabic Unicode Reshaping and BiDi support for PDF generation.
Provides clean glyph shaping for Arabic text without external dependencies.
"""
import re

ARABIC_LETTERS = {
    0x0621: (0xFE80, None, None, None),        # HAMZA
    0x0622: (0xFE81, None, None, 0xFE82),      # ALEF WITH MADDA
    0x0623: (0xFE83, None, None, 0xFE84),      # ALEF WITH HAMZA ABOVE
    0x0624: (0xFE85, None, None, 0xFE86),      # WAW WITH HAMZA
    0x0625: (0xFE87, None, None, 0xFE88),      # ALEF WITH HAMZA BELOW
    0x0626: (0xFE89, 0xFE8B, 0xFE8C, 0xFE8A),  # YEH WITH HAMZA
    0x0627: (0xFE8D, None, None, 0xFE8E),      # ALEF
    0x0628: (0xFE8F, 0xFE91, 0xFE92, 0xFE90),  # BEH
    0x0629: (0xFE93, None, None, 0xFE94),      # TEH MARBUTA
    0x062A: (0xFE95, 0xFE97, 0xFE98, 0xFE96),  # TEH
    0x062B: (0xFE99, 0xFE9B, 0xFE9C, 0xFE9A),  # THEH
    0x062C: (0xFE9D, 0xFE9F, 0xFEA0, 0xFE9E),  # JEEM
    0x062D: (0xFEA1, 0xFEA3, 0xFEA4, 0xFEA2),  # HAH
    0x062E: (0xFEA5, 0xFEA7, 0xFEA8, 0xFEA6),  # KHAH
    0x062F: (0xFEA9, None, None, 0xFEAA),      # DAL
    0x0630: (0xFEAB, None, None, 0xFEAC),      # THAL
    0x0631: (0xFEAD, None, None, 0xFEAE),      # REH
    0x0632: (0xFEAF, None, None, 0xFEB0),      # ZAIN
    0x0633: (0xFEB1, 0xFEB3, 0xFEB4, 0xFEB2),  # SEEN
    0x0634: (0xFEB5, 0xFEB7, 0xFEB8, 0xFEB6),  # SHEEN
    0x0635: (0xFEB9, 0xFEBB, 0xFEBC, 0xFEBA),  # SAD
    0x0636: (0xFEBD, 0xFEBF, 0xFEC0, 0xFEBE),  # DAD
    0x0637: (0xFEC1, 0xFEC3, 0xFEC4, 0xFEC2),  # TAH
    0x0638: (0xFEC5, 0xFEC7, 0xFEC8, 0xFEC6),  # ZAH
    0x0639: (0xFEC9, 0xFECB, 0xFECC, 0xFECA),  # AIN
    0x063A: (0xFECD, 0xFECF, 0xFED0, 0xFECE),  # GHAIN
    0x0641: (0xFED1, 0xFED3, 0xFED4, 0xFED2),  # FEH
    0x0642: (0xFED5, 0xFED7, 0xFED8, 0xFED6),  # QAF
    0x0643: (0xFED9, 0xFEDB, 0xFEDC, 0xFEDA),  # KAF
    0x0644: (0xFEDD, 0xFEDF, 0xFEE0, 0xFEDE),  # LAM
    0x0645: (0xFEE1, 0xFEE3, 0xFEE4, 0xFEE2),  # MEEM
    0x0646: (0xFEE5, 0xFEE7, 0xFEE8, 0xFEE6),  # NOON
    0x0647: (0xFEE9, 0xFEEB, 0xFEEC, 0xFEEA),  # HEH
    0x0648: (0xFEED, None, None, 0xFEEE),      # WAW
    0x0649: (0xFEEF, None, None, 0xFEF0),      # ALEF MAKSURA
    0x064A: (0xFEF1, 0xFEF3, 0xFEF4, 0xFEF2),  # YEH
}

RIGHT_CONNECT_ONLY = {
    0x0621, 0x0622, 0x0623, 0x0624, 0x0625, 0x0627,
    0x062F, 0x0630, 0x0631, 0x0632, 0x0648, 0x0649
}

LAM_ALEF = {
    (0x0644, 0x0622): (0xFEF5, 0xFEF6),
    (0x0644, 0x0623): (0xFEF7, 0xFEF8),
    (0x0644, 0x0625): (0xFEF9, 0xFEFA),
    (0x0644, 0x0627): (0xFEFB, 0xFEFC),
}

def is_arabic(ch: str) -> bool:
    return '\u0600' <= ch <= '\u06FF' or '\uFB50' <= ch <= '\uFDFF' or '\uFE70' <= ch <= '\uFEFF'

def reshape_arabic(text: str) -> str:
    if not text:
        return ""
    if not any(is_arabic(c) for c in text):
        return text

    chars = list(text)
    n = len(chars)
    reshaped = []
    
    i = 0
    while i < n:
        code = ord(chars[i])
        
        # Lam-Alef ligatures
        if code == 0x0644 and i + 1 < n and ord(chars[i+1]) in (0x0622, 0x0623, 0x0625, 0x0627):
            next_code = ord(chars[i+1])
            prev_connected = False
            if i > 0 and ord(chars[i-1]) in ARABIC_LETTERS and ord(chars[i-1]) not in RIGHT_CONNECT_ONLY:
                prev_connected = True
            
            lig = LAM_ALEF.get((code, next_code))
            if lig:
                reshaped.append(chr(lig[1] if prev_connected else lig[0]))
                i += 2
                continue
                
        if code in ARABIC_LETTERS:
            prev_connects = False
            if i > 0:
                prev_code = ord(chars[i-1])
                if prev_code in ARABIC_LETTERS and prev_code not in RIGHT_CONNECT_ONLY:
                    prev_connects = True
            
            next_connects = False
            if i + 1 < n:
                next_code = ord(chars[i+1])
                if next_code in ARABIC_LETTERS:
                    next_connects = True
            
            forms = ARABIC_LETTERS[code]
            if prev_connects and next_connects and forms[2]:
                glyph = forms[2]
            elif prev_connects and forms[3]:
                glyph = forms[3]
            elif next_connects and forms[1]:
                glyph = forms[1]
            else:
                glyph = forms[0]
            
            reshaped.append(chr(glyph) if glyph else chars[i])
        else:
            reshaped.append(chars[i])
        i += 1
        
    return "".join(reshaped)

def bidi_arabic(text: str) -> str:
    """Reshape and reorder Arabic text for PDF rendering"""
    if not text:
        return ""
    text_str = str(text)
    if not any(is_arabic(c) for c in text_str):
        return text_str

    reshaped = reshape_arabic(text_str)
    lines = reshaped.split('\n')
    reordered_lines = []
    for line in lines:
        tokens = re.findall(r'[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]+|[^\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]+', line)
        reversed_tokens = []
        for t in reversed(tokens):
            if any(is_arabic(c) for c in t):
                reversed_tokens.append(t[::-1])
            else:
                reversed_tokens.append(t)
        reordered_lines.append("".join(reversed_tokens))
        
    return "\n".join(reordered_lines)
