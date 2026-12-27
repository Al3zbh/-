# مجلس السادة | THE ROYALS

الملفات: `index.html` (اللعبة)، `admin.html` (الإدارة)، `bank.js` (97 سؤالاً)، `config.js` (الاتصال)، `supabase/` (قاعدة البيانات والدالة).

## النشر من الآيفون
استخدم Safari، وإن لم تظهر خيارات GitHub فاختر «طلب موقع سطح المكتب».

### 1. فك الضغط
في تطبيق الملفات اضغط على ملف ZIP مرة واحدة.

### 2. GitHub
1. في github.com أنشئ مستودعاً (New repository) وفعّل Add a README.
2. Add file ثم Upload files، واختر `index.html` و`admin.html` و`bank.js` و`config.js` و`README.md`، ومعها `schema.sql` من مجلد supabase و`index.ts` من `supabase/functions/admin-ai`.
3. اضغط Commit changes.
4. رفع المجلدات من الآيفون غير متاح غالباً، فانقل الملفين: افتح `schema.sql`، ثم زر القلم، وغيّر اسمه إلى `supabase/schema.sql` ثم Commit.
5. افعل الشيء نفسه مع `index.ts` وسمّه `supabase/functions/admin-ai/index.ts`.

### 3. Vercel
1. ادخل vercel.com بحساب GitHub.
2. Add New ثم Project ثم اختر المستودع (Import).
3. Framework: Other، دون أمر بناء، ثم Deploy.
4. أرسل لأصدقائك رابط الإنتاج من Domains. اللعب المحلي يعمل الآن.

## إعداد Supabase (للأونلاين)
1. أنشئ مشروعاً في supabase.com.
2. انسخ Project URL ومفتاح publishable (أو anon).
3. في GitHub افتح `config.js`، اضغط القلم، ضع القيمتين ثم Commit. يعيد Vercel النشر على الرابط نفسه.
4. SQL Editor: الصق `supabase/schema.sql` ثم Run (مرة واحدة).

## الذكاء الاصطناعي (اختياري ومدفوع)
1. في platform.claude.com أضف رصيداً، وحدد حد إنفاق، ثم أنشئ API Key.
2. في Supabase: Edge Functions ثم Secrets، أضف `ANTHROPIC_API_KEY` و`ADMIN_PASSWORD` (12 حرفاً على الأقل). اختيارياً `DAILY_LIMIT` (الافتراضي 200) و`AI_MODEL`.
3. انشر دالة باسم `admin-ai` من المحرر والصق فيها `index.ts`، وعطّل Verify JWT.
4. افتح `رابطك/admin.html`. **العدد الافتراضي 5؛ ارفعه فقط بعد التأكد من النتائج والتكلفة.** راجع كل سؤال ومصدره قبل القبول.

لا تضع مفتاح Anthropic أو service_role في أي ملف.

## التجربة قبل السهرة
أنشئ غرفة من جوال، وانضم من آخر بالكود، وأكملا سؤالين. أبقِ صفحة المضيف مفتوحة.
