import json,base64,itertools
D=[]
def X(sp,cc,dx,vs): D.append((sp,cc,dx,vs))
for f in ['a_cvs_resp.py','b_gi_renal.py','c_endo_neuro.py','d_haem_id_rheum.py','e_dict_cases.py']:
    src=open(f).read().replace('D = []\ndef X(sp, cc, dx, vs): D.append((sp, cc, dx, vs))','')
    exec(src)
PL=["Sadr City, Baghdad","Karrada, Baghdad","Adhamiya, Baghdad","Kadhimiya, Baghdad","Dora, Baghdad","Mansour, Baghdad","Shula, Baghdad","Husseiniya, Baghdad","Abu Ghraib, Baghdad","Mahmudiya, Baghdad","Hilla, Babylon","Musayyib, Babylon","Kufa, Najaf","Najaf","Karbala","Ain al-Tamr, Karbala","Kut, Wasit","Suwaira, Wasit","Diwaniyah","Shamiya, Diwaniyah","Samawah, Muthanna","Nasiriyah, Dhi Qar","Shatra, Dhi Qar","Amarah, Maysan","Majar al-Kabir, Maysan","Basra","Zubair, Basra","Abu al-Khaseeb, Basra","Qurna, Basra","Ramadi, Anbar","Fallujah, Anbar","Hit, Anbar","Mosul","Tal Afar, Nineveh","Tikrit, Salahuddin","Samarra, Salahuddin","Baqubah, Diyala","Khanaqin, Diyala","Kirkuk","Erbil","Sulaymaniyah","Duhok"]
GEN={"Baghdad","Najaf","Basra","Mosul","Erbil"}
def dia(p):
    if any(k in p for k in ["Basra","Dhi Qar","Maysan","Muthanna","Nasiriyah","Amarah"]): return "south"
    if any(k in p for k in ["Mosul","Nineveh","Tal Afar"]): return "mosul"
    if any(k in p for k in ["Anbar","Ramadi","Fallujah","Hit","Rutba"]): return "west"
    return "bg"
ob=lambda s: base64.b64encode(s.encode()).decode()[::-1]
out=[];cnt={};rot=itertools.cycle(PL);seen=set()
DIFF=['easy','easy','medium','medium','hard']
for sp,cc,dx,vs in D:
    assert len(vs)==5,(dx,len(vs))
    for i,v in enumerate(vs):
        f=v.split('|');assert len(f)==8,(dx,v)
        age,sex,job,place,story,lay,bg,soc=f
        if place in GEN and i>0: place=next(rot)
        cnt[sp]=cnt.get(sp,0)+1
        cid=f"{sp}-{cnt[sp]:03d}"
        out.append({"id":cid,"sp":sp,"cc":cc,"d":DIFF[i],"age":int(age),"sex":"Male" if sex=="M" else "Female","job":job,"from":place,"dia":dia(place),"rel":"relative gives history" in soc,"story":story,"lay":lay,"bg":bg,"soc":soc.replace("relative gives history","").strip(" ;,") ,"x":ob(dx)})
json.dump(out,open('/home/claude/mucom50.github.io/hx/cases.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),cnt,len(D))
import collections;print(collections.Counter(o['cc'] for o in out))
