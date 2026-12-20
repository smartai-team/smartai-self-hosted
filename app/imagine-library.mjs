import {randomUUID} from "node:crypto";

const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const base="/api/imagine/assets/";
const MB=1024*1024;
class LibraryError extends Error {
  constructor(status,code){super(code);this.status=status}
}
function check(ok,status=400,code="INVALID_DOCUMENT"){
  if(!ok) throw new LibraryError(status,code);
}
function label(value,max) {
  check(typeof value==="string" && value.trim() && value.length<=max);
  return value.trim();
}
function handle(name,used) {
  const slug=name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").replace(/^[0-9]+/,"")
    .slice(0,32).replace(/^-+|-+$/g,"")||"asset";
  for(let n=1;;n++) {
    const suffix=n===1?"":"-"+n;
    const candidate=slug.slice(0,32-suffix.length)+suffix;
    if(!used.has(candidate))return candidate;
  }
}
function verifyStill(bytes,mime){
  check(bytes && bytes.length<=5*MB,413,"STILL_TOO_LARGE");
  const start=Buffer.from(bytes.subarray(0,12));
  const ok={
    "image/png":start.toString("hex").startsWith("89504e470d0a1a0a"),
    "image/jpeg":start.toString("hex").startsWith("ffd8ff"),
    "image/webp":start.toString("ascii",0,4)==="RIFF" && start.toString("ascii",8)==="WEBP",
    "image/gif":/^GIF8[79]a/.test(start.toString("ascii")),
  };
  check(ok[mime]===true,400,"INVALID_STILL");
}

// Only a current still in this workspace is eligible. Resolve again at execution,
// never fetch a URL or persist an additional copy of its bytes in the run.
export function readImagineReference(db, reference) {
  const {asset,id,revision}=reference;
  const row=db.prepare(`
    SELECT still.mime, still.bytes
    FROM imagine_stills AS still JOIN imagine_library AS sheet ON sheet.id=still.asset
    WHERE sheet.bucket='assets' AND sheet.id=? AND sheet.revision=?
      AND sheet.document IS NOT NULL AND still.id=?
  `).get(asset,revision,id);
  check(row,409,"REFERENCE_CHANGED_REOPEN_ASSET");
  verifyStill(row.bytes,row.mime);
  check(row.mime!=="image/gif",400,"CHOOSE_A_PNG_JPEG_OR_WEBP_REFERENCE");
  return {mimeType:row.mime,bytes:row.bytes};
}

// Use the authenticated workspace's SQLite file. Never fetch a caller-supplied URL.
export function imagineLibrary(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS imagine_library(
      bucket TEXT NOT NULL, id TEXT NOT NULL, revision INTEGER NOT NULL, document TEXT,
      PRIMARY KEY(bucket,id)
    );
    CREATE TABLE IF NOT EXISTS imagine_stills(
      asset TEXT NOT NULL, id TEXT NOT NULL, mime TEXT NOT NULL, bytes BLOB NOT NULL,
      PRIMARY KEY(asset,id)
    );
  `);
  const list=bucket=>db.prepare("SELECT document FROM imagine_library WHERE bucket=? AND document IS NOT NULL ORDER BY json_extract(document,'$.updatedAt') DESC, rowid DESC")
    .all(bucket).map(row=>JSON.parse(row.document));
  const still=(asset,id)=>db.prepare("SELECT mime,bytes FROM imagine_stills WHERE asset=? AND id=?").get(asset,id);
  function readStill(asset,source){
    check(typeof source==="string");
    const prefix=base+asset+"/images/";
    if(source.startsWith(prefix)){
      const id=source.slice(prefix.length);
      const image=uuid.test(id)&&still(asset,id);
      check(image,400,"INVALID_STILL");
      return {id,...image};
    }
    const run=/^\/api\/runs\/([a-f0-9-]{36})\/image$/.exec(source);
    if(run){
      const image=db.prepare("SELECT image FROM runs WHERE id=? AND feature='imagine' AND status='complete'").get(run[1]);
      check(image?.image,400,"INVALID_STILL");
      return {id:randomUUID(),mime:"image/png",bytes:image.image};
    }
    const match=/^data:(image\/(?:png|webp|jpe?g|gif));base64,/.exec(source);
    check(match,400,"INVALID_STILL");
    const data=source.slice(match[0].length);
    const bytes=Buffer.from(data,"base64");
    check(bytes.toString("base64")===data,400,"INVALID_STILL");
    return {id:randomUUID(),mime:match[1].replace("jpg","jpeg"),bytes};
  }
  function persist(bucket,remove,input){
    const {id,revision}=input;
    check(typeof id==="string"&&uuid.test(id)&&Number.isSafeInteger(revision)&&revision>=0);
    const row=db.prepare("SELECT * FROM imagine_library WHERE bucket=? AND id=?").get(bucket,id);
    check(row ? row.revision===revision && row.document : !remove && revision===0,409,"REVISION_CONFLICT");
    const prior=row&&JSON.parse(row.document);
    const asset=bucket==="assets";
    const clear=()=>db.prepare("DELETE FROM imagine_stills WHERE asset=?").run(id);
    if(remove){
      if(asset)clear();
      // A stale create retry cannot bring back a deleted record.
      db.prepare("UPDATE imagine_library SET document=NULL,revision=revision+1 WHERE bucket=? AND id=?").run(bucket,id);
      return {ok:true};
    }
    const name=label(input.name,asset?48:120);
    const updatedAt=new Date().toISOString();
    const doc={id,name,revision:revision+1,createdAt:prior?.createdAt??updatedAt,updatedAt};
    const count=db.prepare("SELECT count(*) AS n FROM imagine_library WHERE bucket=? AND document IS NOT NULL").get(bucket).n;
    check(prior||count<(asset?80:100),409,"LIBRARY_FULL");
    if(asset){
      const {kind,images,notes=""}=input;
      check(["cast","scene","prop"].includes(kind)&&typeof notes==="string"&&notes.length<=400);
      check(Array.isArray(images)&&images.length>0&&images.length<=12&&new Set(images).size===images.length);
      let total=0;
      const stills=images.map(src=>{
        const image=readStill(id,src);
        verifyStill(image.bytes,image.mime);
        total+=image.bytes.length;
        check(total<=12*MB,413,"ASSET_TOO_LARGE");
        return image;
      });
      const used=new Set(list(bucket).map(x=>x.handle));
      Object.assign(doc,{kind,notes,handle:prior?.handle??handle(name,used),urls:stills.map(s=>base+id+"/images/"+s.id)});
      clear();
      const insert=db.prepare("INSERT INTO imagine_stills VALUES(?,?,?,?)");
      for(const s of stills)insert.run(id,s.id,s.mime,s.bytes);
    }else{
      check(Array.isArray(input.data?.nodes)&&input.data.nodes.length<=100&&
        Array.isArray(input.data.edges)&&input.data.edges.length<=500);
      doc.data=input.data;
    }
    db.prepare("INSERT INTO imagine_library VALUES(?,?,?,?) ON CONFLICT(bucket,id) DO UPDATE SET revision=excluded.revision,document=excluded.document")
      .run(bucket,id,doc.revision,JSON.stringify(doc));
    return asset?{asset:doc}:{graph:doc};
  }
  return {
    read:()=>({assets:list("assets"),graphs:list("graphs")}),
    still,
    referenceAdmission(body,prior,ready) {
      const previous=prior?.operation?.imageReference;
      const conflict={status:409,error:"REQUEST_ID_IN_USE"};
      if(body.reference===undefined && body.sendImageToOpenAI===undefined)
        return previous ? conflict : {};
      if(body.feature!=="imagine" || body.sendImageToOpenAI!==true)
        return {status:400,error:"IMAGE_REFERENCE_CONSENT_REQUIRED"};
      const {asset,id,revision}=body.reference??{};
      if(typeof asset!=="string"||!uuid.test(asset)||typeof id!=="string"||!uuid.test(id)||
          !Number.isSafeInteger(revision)||revision<1)
        return {status:400,error:"INVALID_IMAGE_REFERENCE"};
      const imageReference={asset,id,revision};
      if(prior) {
        if(previous?.asset!==asset||previous.id!==id||previous.revision!==revision)return conflict;
        // Identical retries return the existing receipt, even after asset deletion.
      } else {
        if(!ready)return {status:409,error:"IMAGE_PROVIDER_NOT_CONFIGURED"};
        try{readImagineReference(db,imageReference)}
        catch(e){
          if(e instanceof LibraryError)return {status:e.status,error:e.message};
          throw e;
        }
      }
      return {operation:{imageReference}};
    },
    write(bucket,action,input) {
      db.exec("BEGIN IMMEDIATE");
      try {
        check(["assets","graphs"].includes(bucket)&&["save","delete"].includes(action));
        const result=persist(bucket,action==="delete",input);
        db.exec("COMMIT");
        return [200,result];
      } catch(error) {
        db.exec("ROLLBACK");
        if(error instanceof LibraryError)return [error.status,{error:error.message}];
        throw error;
      }
    }
  };
}
