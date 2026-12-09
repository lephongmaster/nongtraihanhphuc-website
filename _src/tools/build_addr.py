import sqlite3, json, sys
D='/tmp/vau/x/vietnamadminunits/data/'
c=sqlite3.connect(D+'dataset.db')
conv=json.load(open(D+'converter_2025.json'))
new=list(c.execute('select province,ward,provinceKey,wardKey from admin_units order by provinceCode, wardCode'))
P=[];pidx={}
for p,w,pk,wk in new:
    if pk not in pidx: pidx[pk]=len(P); P.append(p)
W=[];widx={}
for p,w,pk,wk in new:
    widx[(pk,wk)]=len(W); W.append([w,pidx[pk]])
# old -> new province
o2n={}
for npk,olds in conv['DICT_PROVINCE'].items():
    for o in olds: o2n[o]=npk
leg=list(c.execute('select province,district,ward,provinceKey,districtKey,wardKey from admin_units_legacy order by provinceCode,districtCode,wardCode'))
OP=[];opidx={};OD=[];odidx={}
# old ward full key -> new ward key
oldw2new={}
for npk,m in conv['DICT_PROVINCE_WARD_NO_DIVIDED'].items():
    for nwk,olds in m.items():
        for o in olds: oldw2new[o]=(npk,nwk)
for npk,m in conv['DICT_PROVINCE_WARD_DIVIDED'].items():
    for o,choices in m.items():
        d=[x for x in choices if x.get('isDefaultNewWard')] or choices
        oldw2new.setdefault(o,(npk,d[0]['newWardKey']))
OW=[];miss=0
for p,dn,w,pk,dk,wk in leg:
    if pk not in opidx:
        opidx[pk]=len(OP); OP.append([p,pidx[o2n[pk]]])
    if (pk,dk) not in odidx:
        odidx[(pk,dk)]=len(OD); OD.append([dn,opidx[pk]])
    if not w: continue
    t=oldw2new.get(f'{pk}_{dk}_{wk}')
    ni=widx.get(t,-1) if t else -1
    if ni<0: miss+=1
    OW.append([w,odidx[(pk,dk)],ni])
out={'v':'2025-07-01','P':P,'W':W,'OP':OP,'OD':OD,'OW':OW}
s=json.dumps(out,ensure_ascii=False,separators=(',',':'))
open(sys.argv[1],'w').write(s)
print(len(P),len(W),len(OP),len(OD),len(OW),'miss',miss,'bytes',len(s.encode()))
