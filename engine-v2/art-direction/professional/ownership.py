"""Compile selective ownership exclusions into retained native presentation CSS.
The selector's specificity is unchanged. Legacy rules remain applicable to every
unowned element. Never rewrite game JS, image bytes, data or hitbox styles.
"""
import re
import tinycss2
from tinycss2.ast import LiteralToken
PAINT={"background","color","box-shadow","text-shadow","border","border-radius","outline","text-decoration","fill","stroke","filter","backdrop-filter"}
GEOMETRY={"display","position","inset","top","left","right","bottom","width","height","min-width","min-height","max-width","max-height","box-sizing","margin","padding","gap","row-gap","column-gap","grid","flex","align","justify","place","overflow","transform","z-index","order"}
TEXT={"font","line-height","letter-spacing","text-align","text-transform","white-space"}
def group(prop):
    if prop.startswith("--"):return ""
    for key,props in (("paint",PAINT),("geometry",GEOMETRY),("text",TEXT)):
        if prop in props or any(prop.startswith(p+"-") for p in props):return key
    return ""
def selectors(tokens,kind):
    # Commas in :is/:has/:not and attribute blocks are nested tokens.
    groups=[[]]
    for t in tokens:
        if t.type=="literal" and t.value==",":groups.append([])
        else:groups[-1].append(t)
    result=[]
    for sel in groups:
        # Exclude the final compound's subject; place before a pseudo element.
        while sel and sel[-1].type=="whitespace":sel.pop()
        if not sel:raise ValueError("empty selector")
        pos=len(sel)
        for i in range(len(sel)-1):
            if sel[i].type=="literal" and sel[i].value==":":
                n=sel[i+1]
                if (n.type=="literal" and n.value==":") or (n.type=="ident" and n.value.lower() in {"before","after","first-line","first-letter"}):
                    pos=i;break
        gate=':not(:where([data-nl-v3-own~="'+kind+'"]))'
        result.append(tinycss2.serialize(sel[:pos])+gate+tinycss2.serialize(sel[pos:]))
    return ",".join(result)
def rewrite_rules(rules,metrics):
    chunks=[]
    for rule in rules:
        if rule.type=="at-rule" and rule.content is not None and rule.lower_at_keyword in {"media","supports","container","layer","scope"}:
            chunks.append("@"+rule.at_keyword+tinycss2.serialize(rule.prelude)+"{"+rewrite_rules(tinycss2.parse_rule_list(rule.content,skip_comments=False,skip_whitespace=False),metrics)+"}")
        elif rule.type=="qualified-rule":
            decl=tinycss2.parse_declaration_list(rule.content,skip_comments=False,skip_whitespace=False)
            if any(d.type not in {"declaration","whitespace","comment"} for d in decl):
                # Do not guess about unsupported nesting or malformed source.
                chunks.append(tinycss2.serialize([rule]));metrics["untouchedUnparsed"]+=1;continue
            ordered=[]
            for d in decl:
                if d.type!="declaration":continue
                # Keep native hidden state, focus visibility and geometry for
                # unowned elements. Hidden controls never become visible.
                k=group(d.lower_name)
                if d.lower_name=="display" and tinycss2.serialize(d.value).strip().lower()=="none":k=""
                if ordered and ordered[-1][0]==k:ordered[-1][1].append(d)
                else:ordered.append((k,[d]))
            if not any(k for k,_ in ordered):
                chunks.append(tinycss2.serialize([rule]));continue
            for k,ds in ordered:
                pre=selectors(rule.prelude,k) if k else tinycss2.serialize(rule.prelude)
                chunks.append(pre+"{"+tinycss2.serialize(ds)+"}")
                if k:metrics[k]+=len(ds)
        else:chunks.append(tinycss2.serialize([rule]))
    return "".join(chunks)
def rewrite_css(css):
    metrics={"paint":0,"geometry":0,"text":0,"untouchedUnparsed":0}
    return rewrite_rules(tinycss2.parse_stylesheet(css,skip_comments=False,skip_whitespace=False),metrics),metrics
def selftest():
    source='#app#app .panel:is(.a,.b),button::before{color:red!important;display:grid;--x:4;background:url("data:image/png;base64,abc");display:none}@media(min-width:1000px){.panel{width:200px}}'
    out,m=rewrite_css(source)
    assert '#app#app .panel:is(.a,.b):not(:where([data-nl-v3-own~="paint"]))' in out
    assert 'button:not(:where([data-nl-v3-own~="paint"]))::before' in out
    assert 'display:none' in out and '--x:4' in out and 'data:image/png;base64,abc' in out
    assert m["paint"]==2 and m["geometry"]==2,m
if __name__=="__main__":selftest();print("PRESENTATION_OWNERSHIP_SELFTEST_PASS")
