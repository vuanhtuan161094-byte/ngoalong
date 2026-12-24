"""Keep opaque media out of the Unicode game module without changing media bytes."""
import re

START = '<!-- NL-MEDIA -->'
END = '<!-- /NL-MEDIA -->'
MODULE = '<script type="module">\n(()=>{\'use strict\';'
# Only whole JSON string values. No code, arbitrary markup, keys or escaped strings.
MEDIA = re.compile(r'(?<!\\)"((?:data:(?:audio|image)/[\w.+-]+;base64,)?[a-zA-Z0-9+/=]{2048,})"(?=[,}\]]|$)')


def strip_bank(html):
    if START not in html and END not in html:
        return html
    if html.count(START) != 1 or html.count(END) != 1 or html.index(END) < html.index(START):
        raise ValueError("Invalid offline media boundaries")
    return html[:html.index(START)] + html[html.index(END)+len(END):]


# One immutable group read. Keep the string for later/repeated consumers,
# release only the DOM container; never invalidate data URLs or asset bytes.
# This is inside the removable media-bank boundary, so rebuilding is idempotent.
READER = """<script>
(()=>{'use strict';
 const groups=new Map();let reads=0,bytes=0;
 window.__NL_MEDIA_SLICE__=(id,start,end)=>{
   let value=groups.get(id);
   if(value===undefined){
     const el=document.getElementById('nl-media-'+id);
     if(!el)throw Error('Missing offline media group '+id);
     value=el.textContent;groups.set(id,value);bytes+=value.length;el.remove();
   }
   if(start<0||end<start||end>value.length)throw Error('Invalid offline media slice '+id);
   reads++;
   return value.slice(start,end);
 };
 window.__NL_MEDIA_BANK_STATS__=()=>({groups:groups.size,reads,logicalBytes:bytes,remainingNodes:document.querySelectorAll('script[id^="nl-media-"]').length});
})();
</script>"""


class MediaBank:
    """Intern duplicate strings. Limit tokenizer runs and DOM nodes by grouping."""
    def __init__(self):
        self.groups = []
        self.refs = {}
        self.size = 0

    def encode(self, serialized_json):
        return MEDIA.sub(self._reference, serialized_json)

    def _reference(self, match):
        value = match[1]
        if value in self.refs:
            return self.refs[value]
        if not self.groups or self.size + len(value) > 512 * 1024:
            self.groups.append([])
            self.size = 0
        self.groups[-1].append(value)
        start = self.size
        self.size += len(value)
        ref = f'window.__NL_MEDIA_SLICE__({len(self.groups)},{start},{self.size})'
        self.refs[value] = ref
        return ref

    def install(self, html):
        if html.count(MODULE) != 1 or START in html or END in html:
            raise ValueError("Offline media installation anchor drift")
        blocks = [f'<script id="nl-media-{i}" type="application/octet-stream">{"".join(group)}</script>'
                  for i, group in enumerate(self.groups, 1)]
        return html.replace(MODULE, START + '\n'.join(blocks) + READER + END + MODULE, 1)
