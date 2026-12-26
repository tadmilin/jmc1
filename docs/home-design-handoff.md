# ส่งต่องานออกแบบบ้าน 3D · 26 ธ.ค. 2026

ซอร์สอยู่บนสาขา `redesign-2026` ที่ `src/app/home-design/` เปิด `/home-design` หรือเปิดไฟล์ `public/jmc-home-3d.html` หลัง `pnpm build` ด้วย Chrome หรือ Edge ที่รองรับ WebGL 2 กด **บันทึกแบบ** เพื่อดาวน์โหลด JSON พร้อมพิกัดและรูปก่อนปิด ระวังข้อมูลส่วนบุคคลเมื่อส่งต่อไฟล์

## การส่งให้ลูกค้า

ส่ง HTML หนึ่งไฟล์ได้โดยตรง หรือส่ง ZIP ให้ผู้รับแตกไฟล์และเปิด HTML ใน Chrome หรือ Edge บนคอมพิวเตอร์ มีวิธีใช้ในเมนูบ้านและบันทึกภาพ PNG ได้ทั้งแปลนกับ 3D การเปิดไฟล์ในแอปแชตอาจไม่รัน JavaScript

หากต้องส่งแบบเฉพาะราย เปิดไฟล์แล้วกด **ส่งต่อ** เพื่อสร้าง HTML พร้อมแบบและเวลาแดด ผู้รับแก้ต่อและส่งต่ออีกครั้งได้ ค่าเริ่มต้นตัดรูปและพิกัดผู้ใช้ รีเซ็ตพิกัดเป็นร้านและล้างข้อมูลแดดของจุดเดิม ไฟล์ยังมีชื่อและงบประมาณ การบันทึก JSON สำหรับเก็บเองรวมภาพและพิกัด ทดสอบส่งต่อสองทอดในโปรไฟล์ Chrome ใหม่ขณะออฟไลน์แล้ว ยังไม่ได้ส่งให้ผู้รับภายนอก

## ส่วนที่ทำแล้ว

- `src/app/home-design/` เป็นหน้า Next.js แยก layout ที่ `/home-design` เชื่อมผ่าน `src/content/site.ts`, `SiteHeader.tsx`, pages sitemap และ `llms.txt`
- `design.ts` เก็บแบบและตรวจไฟล์ด้วย Zod พื้นที่บ้านเป็นสี่เหลี่ยม 1–4 ชั้น ห้องแบ่งตามแกน ผนังแยกวาดเฉียงได้ ห้องกับผนังที่แก้เองไม่ปรับตามกันโดยอัตโนมัติ `Plan.tsx` เป็นแปลน SVG ส่วน `house.ts`, `viewport.ts` และ `furniture.ts` ใช้ [Three.js](https://github.com/mrdoob/three.js) สร้างโมเดลและพื้นผิวด้วยโค้ด มีเฟอร์นิเจอร์และของตกแต่ง 15 แบบ ไม่มีเสียงหรือไฟล์โมเดลสำเร็จรูป ตรวจ [Pascal Editor](https://github.com/pascalorg/editor) เป็นข้อมูลอ้างอิง ไม่ได้รวมแพ็กเกจนั้น `placement.ts` ตรวจกรอบชนกันและเตือนเมื่อขวางประตูหรือเลยขอบพื้นที่ ผู้ใช้ยังย้ายเองได้
- `Photos.tsx` อ่านเส้นดำตรงแนวตั้งและนอนจากภาพแปลน ปรับการหมุน ครอป และป้อนความกว้างลึกก่อนใช้ ตรวจเส้นสีส้ม เลือกเริ่มชั้นเปล่าหรือเพิ่มเฉพาะแนวใหม่ รูปหน้าตรงใช้ทาบสี่ด้านหรือผนังหลังในห้อง ภาพนูนจาก [Depth Anything V2 Small](https://github.com/DepthAnything/Depth-Anything-V2) เป็นมุมมองแยก ประเมินได้เพียงความลึกสัมพัทธ์ ขนาดจริงและด้านที่ถูกบังต้องวัดเพิ่ม ภาพประมวลผลในเครื่องผ่าน worker และ ONNX Runtime Web ปุ่ม AI โหลด [โมเดลที่ตรึงเวอร์ชัน](https://huggingface.co/onnx-community/depth-anything-v2-small/tree/4472b7362082ad9968fee890ca0f1e5aca36b93d) ราว 27 MB เมื่อเปิดครั้งแรก หน้าเว็บใช้ WASM เพิ่มรวมราว 42 MB
- `LocationPanel.tsx` รับพิกัด ลิงก์แบบเต็ม หรือ GPS ที่ผู้ใช้อนุญาต ตรวจกรอบพิกัดโดยประมาณ ใช้ [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) และ Street View ดูประกอบเท่านั้น หากต้องการฝังแผนที่ ตั้ง `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` ตอน build โดยจำกัด API และ referrer ตาม [Maps Embed](https://developers.google.com/maps/documentation/embed/embedding-map) ไม่ได้ดึงสิ่งปลูกสร้างจริงมาเป็นเมช
- `solar.ts` ใช้ [สมการ NOAA](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) และเวลาไทย เลือกผนังเต็มความสูงหรือเดินชมเพื่อดูเงาจากผนังจริงในแบบ โหมดตัดผนังมีเงาตามรูปที่ตัด เลือกหลังคาเพิงหมาแหงน หลังคาแบน หรือจั่วสมมาตร แผงบนจั่วเลือกหน้า หลัง หรือแบ่งสองด้านได้ ปรับทิศ มุม แผง และอาคารบังแดดหนึ่งหลัง ตรวจแสงตรงที่กึ่งกลางแผงเป็นรายชั่วโมงของวันกลางเดือน ใช้ [แบบจำลองแสงกระจาย](https://pvpmc.sandia.gov/modeling-guide/1-weather-design-inputs/plane-of-array-poa-irradiance/calculating-poa-irradiance/poa-sky-diffuse/isotropic-sky-diffuse-model/) ผู้ใช้กดส่งเฉพาะพิกัดปัดสองตำแหน่งเพื่ออ่านค่าเฉลี่ยรายเดือนจาก [NASA POWER](https://power.larc.nasa.gov/docs/services/api/temporal/climatology/) หรือใส่ค่าเอง ความสูญเสียจากต้นไม้และวัตถุอื่นต้องกรอกเอง ราคาตัวอย่างปรับได้ รายรับขายไฟเริ่มที่ศูนย์ คืนทุนแบบง่าย ไม่รวมดอกเบี้ยหรือการเสื่อมแผง ต้องตรวจหน้างานและสัญญาก่อนลงทุนหรือก่อสร้าง

## การตรวจและงานถัดไป

- ตรวจบิลด์และไฟล์ลูกค้าแยกจากฐานจริงด้วย Node 22 และ pnpm 8.15.4 ใช้ MongoDB ชั่วคราวในเครื่องและค่าจำลอง ทดสอบไฟล์ที่สร้างจากบิลด์ผ่าน Playwright รวมถึงเปิด HTML จาก ZIP จริงผ่าน file URL
- `pnpm exec tsx scripts/check-home-design.ts` และสคริปต์ `check-plan-import.ts`, `check-placement.ts`, `check-solar.ts` ใน `scripts/` ผ่าน พร้อม ESLint เฉพาะส่วน และ `pnpm exec tsc --noEmit --incremental false --allowImportingTsExtensions` ถ้าไม่ใส่แฟล็กสุดท้ายพบ TS5097 เดิมที่ `scripts/fix-slugs.ts:35`
- Chrome headless พร้อม reduced motion ตรวจ 390, 1440 px เช็กเมนู 1024 px รวมสร้างบ้าน แบ่งห้อง แก้แปลน วางและลากของ เปิดไฟล์ที่บันทึก ปฏิเสธไฟล์ผิดรูปแบบ เปลี่ยนแสงและสิ่งบังแดด ส่งออก PNG และดูภาพมีความลึก ตัวอย่าง Intel UHD ที่ 1440×908 มีช่วงเวลามัธยฐานระหว่างเฟรมราว 6.9 ms ไม่มี draw call เพิ่มขณะพัก วัดเฉพาะฉากตัวอย่าง ยังไม่ได้ทดสอบเครื่องมือถือจริงหรือ Google Embed ด้วยคีย์จริง
- `pnpm build` เรียก `scripts/package-home-design.ts` ผ่าน `postbuild` เพื่อเขียน `public/jmc-home-3d.html` ที่ Git ละเว้น ใช้ esbuild กับ CSS และฟอนต์จาก Next.js รวมตัวประมวลผล WASM แบบบีบอัด เรียก `pnpm exec tsx scripts/package-home-design.ts` หลังบิลด์เดิมหากต้องสร้างไฟล์ใหม่ เมื่อต้องการส่งเป็น ZIP ให้บีบอัดไฟล์ HTML ที่ได้คู่กับคำแนะนำเปิดไฟล์
- งานถัดไปเมื่อต้องการเปิดใช้สาธารณะ ให้ทดสอบกับบ้านจริงที่วัดไว้ เทียบพิกัด แนวผนัง ทิศ เงา และบิลไฟ รวมถึงเครื่องมือถือจริง
