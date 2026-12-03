import json,urllib.request,concurrent.futures as cf,sys
mau=json.load(open('mau.json')); luat=json.load(open('luat.json'))
def goi(k,m):
  req=urllib.request.Request('https://nmh-day-chuyen-phim.netlify.app/api/cham',data=json.dumps({'truyen':mau[k],'luat':luat,'mo_hinh':m}).encode(),headers={'Content-Type':'application/json'})
  try: return k,m,json.load(urllib.request.urlopen(req,timeout=70))
  except Exception as e: return k,m,{'loi':str(e)+ (e.read().decode() if hasattr(e,'read') else '')}
mos=sys.argv[1].split(',')
with cf.ThreadPoolExecutor(6) as ex:
  kq=list(ex.map(lambda a:goi(*a),[(k,m) for k in mau for m in mos]))
json.dump(kq,open('kq_'+'_'.join(mos)+'.json','w'),ensure_ascii=False,indent=1)
for k,m,r in kq:
  if 'loi' in r: print(k,m,'LOI',r['loi'][:300]); continue
  print(f"{k:6} {r['mo_hinh']:22} {r['ket_luan']:5} chu={r['so_chu']} tok={r['usage']['prompt_tokens']}/{r['usage']['completion_tokens']} {r['giay']:.0f}s | " + ' '.join(f"{c['ma']}:{'Đ' if c['dat'] else 'T'}" for c in r['cham']))
