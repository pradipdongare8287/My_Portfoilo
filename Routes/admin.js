const express = require('express');
const routes = express.Router()
const mysql = require('mysql2');
const util = require('util');
const session = require('express-session');
const fileupload = require('express-fileupload');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcrypt')

require('dotenv').config();
const nodemailer = require('nodemailer');
const { traceDeprecation } = require('process');


const cloudinary = require('../src/cloudnary.js');
const { error } = require('console');


routes.use(session({
    secret:'mykey',
    resave:false,
    saveUninitialized:true
}))



routes.use(express.static('public'))

var database = mysql.createPool({
    host:'bnbnpjlwouew0p07mjrd-mysql.services.clever-cloud.com',
    user:'uv2js8mxroohueg0',
    password:'19tYHEBa0uTxgTQWVy3i',
    database:'bnbnpjlwouew0p07mjrd',
    timezone: '+05:30',
    waitForConnections: true,
    connectionLimit: 2,
    queueLimit: 0,
    port:3306
  })

function session_check(req,res,next){
    if(req.session.username){
        next()
    }
    else{
        res.redirect('/admin/login')
    }
}

 routes.use(async(req,res,next)=>{
    var selectdata = `select * from hero`
    var data = await query(selectdata)

    var user={
        photo: data[0].Photo,
        name1: data[0].name
    }
   
    res.locals.hederedata=user
     next();
  })

  //==================login acctivity time===============================
  function timeAgo(date) {
    const seconds = Math.floor(
        (Date.now() - new Date(date).getTime()) / 1000
    );

    if (seconds < 60) return `${seconds} seconds ago`;

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minutes ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hours ago`;

    const days = Math.floor(hours / 24);
    return `${days} days ago`;
}


// ==================================================

                        // HEADER DATA

routes.use(async (req, res, next) => {

                                    if (!req.session.lid) {
                                        return next();
                                    }

                                        var id = req.session.lid;

                                         var sql = `SELECT L.*, h.*FROM login AS L INNER JOIN hero AS h ON L.lid = h.sr_No WHERE h.sr_No = ?`;
                                         var total_login = 'SELECT COUNT(*) AS login_count FROM login_history'
                                         var last_login = `SELECT *FROM login_history ORDER BY login_date DESC LIMIT 1 OFFSET 1;`
                                         var new_message_total_count = 'SELECT COUNT(*) AS new_message_count FROM contact_save where status="Pending"'
                                         var logins = await query(total_login)
                                         var last_log = await query(last_login)
                                         var new_message_count = await query(new_message_total_count)

                                        
                                         var data = await query(sql, [id]);

                                      
                                            res.locals.headerData = {
                                                name: data[0].name,
                                                photo: data[0].Photo,
                                                all_login_count : logins[0].login_count ,
                                                last_use : last_log[0].login_date,
                                                new_message: new_message_count[0].new_message_count,
                                                
                                            };

                                            // console.log(res.locals.headerData)
                                            
                                        
                                            res.locals.timeAgo = timeAgo;
                                            next();
                                        });


var query = util.promisify(database.query).bind(database);

routes.use(express.urlencoded({extended:true}))

routes.use(fileupload({
    useTempFiles: true
}));

// ========================================================================================================

            // LOGIN PAGE AND DASHBORD

routes.get('/', session_check, async (req, res) => {
    // res.send(req.session)
    var username = req.session.username

  var website_visitor_data_anylysics =  'SELECT  MONTH(visit_time) AS month,COUNT(*) AS total_visitors FROM website_visits GROUP BY MONTH(visit_time) ORDER BY MONTH(visit_time)'
   
    var New_message = 'SELECT COUNT(*) AS pending_count FROM contact_save WHERE status = "pending"'
    var Certificats = 'SELECT COUNT(*) AS certificat_count FROM certificates'
    var web_visitors = 'SELECT COUNT(*) AS web_visitors_count FROM website_visits'
    var recent_new_message = 'SELECT * FROM contact_save WHERE status = "pending" ORDER BY cid LIMIT 5'
    var projects_total_count = 'SELECT COUNT(*) AS project_count FROM blog'

        var first_new_five_message = await query(recent_new_message)
        var website_visite = await query(web_visitors)
        var total_certificats = await query(Certificats)
        var New_messages = await query(New_message)
        var total_project = await query(projects_total_count)



      // Visitor Analytics Query
    var visitor_analytics_result = await query(website_visitor_data_anylysics);

     // January ते December पर्यंत 0 visitors
    let monthlyVisitorData = Array(12).fill(0);

     // Database मधून Monthly Visitors Data
    visitor_analytics_result.forEach((row) => {

        monthlyVisitorData[row.month - 1] = row.total_visitors;

    });
          
        res.render('admin/dashboard.ejs', { username: username,New_messages: New_messages[0].pending_count,Certificats: total_certificats[0].certificat_count,website_visite: website_visite[0].web_visitors_count,new_message: first_new_five_message, total_project: total_project[0].project_count, monthlyVisitorData: monthlyVisitorData });

})
    

                
            






routes.get('/login',(req,res)=>{
    res.render('admin/login.ejs');
})
routes.get('/forget-password',(req,res)=>{
    res.render('admin/forgot-password.ejs');
})

routes.get('/add_user',(req,res)=>{
    res.render('admin/add_user.ejs');
})


routes.post('/add_new_user',async(req,res)=>{
    var {email,password}=req.body;
    var insert = `insert into login(username,password)values(?,?)`;
    var ins = await query(insert,[email,password]);
    res.redirect('/admin/add_user')


})



routes.post('/login_check', async (req, res) => {

    try {

        const { username, password } = req.body;

        const select = `SELECT * FROM login WHERE username = ? `;
        const sel = await query(select, [username]);

        if (sel[0] && await bcrypt.compare(password , sel[0].password) ) {

            req.session.lid = sel[0].lid;
            req.session.username = sel[0].username;

            // SAVE LOGIN HISTORY
            const login_history = 'INSERT INTO login_history () VALUES ()';
            await query(login_history);

            const emailHTML = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
</head>
<body>
    <div style="background:#f1f5f9;padding:30px;font-family:Arial;">
        <div style="max-width:600px;margin:auto;background:white;padding:25px;border-radius:15px;">

            <div style="background:#111827;padding:25px;text-align:center;">
                <h1 style="color:white;">🔐 Admin Login Alert</h1>
                <p style="color:#c7d2fe;">Pradip Dongare Portfolio</p>
            </div>

            <div style="padding:20px;">
                <h2 style="color:#0f172a;">Welcome back, Pradip! 👋</h2>

                <p style="color:#64748b;">Your Admin Login was successful.</p>

                <div style="background:#ecfdf5;padding:20px;border-radius:10px;">
                    <h3 style="color:#065f46;">✓ Login Successful</h3>
                </div>

                <p><b>Username:</b> ${username}</p>
                <p><b>Password:</b> ${password}</p>

                <p><b>Date:</b> ${new Date().toLocaleDateString('en-IN')}</p>
                <p><b>Time:</b> ${new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})}</p>

                <hr>

                <p style="color:#9a3412;">
                    🛡️ If you don't recognize this login, change your password immediately.
                </p>

                <h3>Regards,<br>Pradip Dongare 🙏🏻 <br/>
                  Portfolio Sequrity System
                 ❤️</h3>
            </div>

            <div style="background:#f8fafc;padding:20px;text-align:center;">
                © ${new Date().getFullYear()} Pradip Dongare Portfolio
            </div>

        </div>
    </div>
</body>
</html>
`;

            // BREVO EMAIL ALERT
            const response = await fetch(
                'https://api.brevo.com/v3/smtp/email',
                {
                    method: 'POST',
                    headers: {
                        'accept': 'application/json',
                        'api-key': process.env.BREVO_API_KEY,
                        'content-type': 'application/json'
                    },
                    body: JSON.stringify({
                        sender: {
                            name: 'Pradip Shankar Dongare',
                            email: 'mylaptopdell1212@gmail.com'
                        },
                        to: [
                            {
                                email: 'pradipshankardongare@gmail.com'
                            }
                        ],
                        subject: 'Security Alert - New Admin Login Detected',
                        htmlContent: emailHTML
                             
                    })
                }
            );

            const result = await response.text();

            if (response.ok) {
                console.log('Email Sent Successfully:', result);
            } else {
                console.log('Brevo Email Error:', response.status, result);
            }

            return res.redirect('/admin');

        } else {

            return res.redirect('/admin/login');

        }

    } catch (error) {

        console.log('Login Error:', error);
        return res.redirect('/admin/login');

    }

});


 routes.get('/logout',session_check,(req,res)=>{
    req.session.destroy();
    res.redirect('/admin/login')
})

// ======================================================================================

    // SKILL SECTION

routes.get('/add_skill',session_check,(req,res)=>{
    var username = req.session.username
    res.render('admin/add_skill.ejs',{username:username})
})



routes.post('/add_skill_save',session_check,async(req,res)=>{
    var {tecnology,percentage}=req.body;
    var insert =`insert into technicalskills(tecnology,percentage)values(?,?)`
    var ins = await query(insert,[tecnology,percentage]);
    res.redirect('/admin/add_skill')
})

routes.get('/edit_skill',session_check,async(req,res)=>{
    var username = req.session.username
    var select = `select * from technicalskills`
    var sel = await query(select)
    // res.send(sel)
    res.render('admin/edit_skill.ejs',{skill:sel,username:username})
})

routes.get('/del_tech/:id',session_check,async(req,res)=>{
  var id = req.params.id;
  var delete1 = `delete from technicalskills where tech_id=?`
  var del = await query(delete1,[id],(err,result)=>{
    res.redirect('/admin/edit_skill')
  });

})

// ===========================================================================================

        // ADMIN SECTION AND EDUCATION SECTION

       
routes.get('/add_experience',session_check,(req,res)=>{

    

    var username = req.session.username
    res.render('admin/add_experience.ejs',{username:username})
})

routes.post('/save_expirence',session_check,async(req,res)=>{
   var {experience_year,Position,experience_company,experience_disc}=req.body;
    var insert=`insert into experience(experience_year,Position,experience_company,experience_disc)values(?,?,?,?)`
    var ins = await query(insert,[experience_year,Position,experience_company,experience_disc]);
    res.redirect('/admin/add_experience')
})

routes.get('/manage_Experience',session_check,async(req,res)=>{

    var username = req.session.username

    var select = `select * from experience`
    var edu = `select * from education`
    var sel = await query(select)
    var educ = await query(edu)
    res.render('admin/manage_experience.ejs',{experience:sel,eduction:educ,username:username})
})

routes.post('/save_education',session_check,async(req,res)=>{
 var {eduction_year,qualification,university}=req.body;
    var insert = `insert into education(Eduction_year,Qualification,University)
                    values(?,?,?)`

    var ins = await query(insert,[eduction_year,qualification,university],(err,result)=>{
        res.redirect('/admin/add_experience')
    })
})

routes.get('/del_exp/:id',session_check,async(req,res)=>{
    var id = req.params.id;
    var delete1 = `delete from experience where experience_id=?`
    var del = await query(delete1,[id])
    res.redirect('/admin/manage_Experience')
    
})

routes.get('/del_edu/:id',session_check,async(req,res)=>{
    var id = req.params.id
    var delete2 =  `delete from education where edu_id=?`
    var del = await query(delete2,[id]);
    // res.send(del)
   res.redirect('/admin/manage_Experience')
})

// =================================================================================================
// =================================================================================================

routes.get('/add_service',session_check,(req,res)=>{
    var username = req.session.username
    res.render('admin/add_service.ejs',{username:username})
})


routes.post('/add_service',session_check,async(req,res)=>{
    var {Service_name,Service_icon,Service_discription}=req.body;

    var insert =`insert into services(Service_name,Service_icon,Service_discription)
                values(?,?,?)`
    var ins = await query(insert,[Service_name,Service_icon,Service_discription,]);
    res.redirect('/admin/add_service')
})

routes.get('/managae_service',session_check,async(req,res)=>{
    var username = req.session.username
    var select = `select * from services`
    var sel = await query(select);
    res.render('admin/manage_service.ejs',{service:sel,username:username})
})

routes.get('/del_ser/:id',session_check,async(req,res)=>{
    var id = req.params.id;
    var delete1 = `delete from services where sr_id=?`
    var del = await query(delete1,[id]);
    res.redirect('/admin/managae_service')
})

// ===============================================================================================
// ===============================================================================================



routes.get('/add_project_section',session_check,(req,res)=>{
    var username = req.session.username
    res.render('admin/add_project.ejs',{username:username})
})

routes.post('/add_project', session_check, async (req, res) => {

    var { project_name, project_category } = req.body;
    var video = req.files.project_video;

    var newname = Date.now() + '_' + video.name.replace(/\.[^/.]+$/, '');

    try {

        console.log("UPLOAD START");

        console.log("TEMP PATH:", video.tempFilePath);
        console.log("FILE EXISTS:", fs.existsSync(video.tempFilePath));
        console.log("FILE SIZE:", fs.statSync(video.tempFilePath).size);
        console.log("MIME TYPE:", video.mimetype);

        if (!fs.existsSync(video.tempFilePath)) {
            return res.send("Video temp file not found");
        }

        // Cloudinary Video Upload
        var result = await cloudinary.uploader.upload(
            video.tempFilePath,
            {
                folder: 'Portfolio',
                public_id: newname,
                resource_type: 'video'
            }
        );
        await fs.promises.unlink(video.tempFilePath);
        // console.log("VIDEO UPLOADED:", result.public_id);

        // Database Insert
        var insert = `INSERT INTO portfolio
        (Project_name, Project_category, Background_img)
        VALUES (?, ?, ?)`;

        await query(insert, [
            project_name,
            project_category,
            newname
        ]);

        console.log("DATABASE SAVED");

        res.redirect('/admin/add_project_section');

    } catch (error) {

        console.log("UPLOAD ERROR:", error);
        res.send("Video upload failed");
    }

});

routes.get('/manage_project',session_check,async(req,res)=>{
    var username = req.session.username
    var select = `select * from portfolio`
    var sel = await query(select)
   res.render('admin/manage_project.ejs',{project:sel,username:username})
})

routes.get('/add_certificate',(req,res)=>{
    res.render('admin/Add_certificate.ejs')
})

routes.post('/uploade_certificate',async(req,res)=>{
    var {certificate_name,institute_name}=req.body

    var certificat_img = req.files.certificate_image
    var new_name = Date.now()+req.files.certificate_image.name.replace(/\.[^/.]+$/, '');
    
  // Cloudinary upload
        var result = await cloudinary.uploader.upload(
          certificat_img.tempFilePath,
          {
            folder:'Portfolio',
            public_id: new_name,
            resource_type:'image'
          }
        )
        await fs.promises.unlink(certificat_img.tempFilePath);

    var save_certificate = `insert into certificates (certificate_name,certificate_decleare_institude,certificate_img)values(?,?,?)`

    var certificate = await query(save_certificate,[certificate_name,institute_name,new_name])
    
    res.redirect('/admin/add_certificate')

})

routes.get('/manage_manage',async(req,res)=>{
    var select_all_certificate = `select * from certificates`
    var certificate = await query(select_all_certificate)
    res.render('admin/Manage_certificate.ejs',{certificate:certificate})
    
})

routes.get('/delete_certificate/:id/:img',async(req,res)=>{
    var certificate_photo = req.params.certificate
    var id = req.params.id;

    var delete_cerficate_img = await cloudinary.uploader.destroy(
      'Portfolio/'+certificate_photo,
      {
        resource_type: 'image'
      }
    )

    var delete_certificate = `delete from certificates where cid=?`
    var delete1 = await query(delete_certificate,[id]);
    res.redirect('/admin/manage_manage')
})

// routes.get('/del_project/:id/:img',session_check,async(req,res)=>{
//     var id = req.params.id;
//     var delimg = req.params.img
//     var del = path.join(__dirname,'../','public',delimg)
//     fs.unlink(del,(err)=>{})
    
//     var delete1 = `delete from portfolio where id=?`
//     var del = await query(delete1,[id]);
//     res.redirect('/admin/manage_project')
// })
// ================================================================================================================
// ================================================================================================================



routes.get('/del_project/:id/:img', session_check, async (req, res) => {

    var id = req.params.id;
    var delimg = req.params.img;

    try {

        // Delete video from Cloudinary
        var cloudinary_delete = await cloudinary.uploader.destroy(
            'Portfolio/' + delimg,
            {
                resource_type: 'video'
            }
        );

        // Delete project from database
        var delete1 = `DELETE FROM portfolio WHERE id=?`;

        await query(delete1, [id]);

        console.log("PROJECT DELETED");

        res.redirect('/admin/manage_project');

    } catch (error) {

        console.log("DELETE ERROR:", error);

        res.send("Project delete failed");
    }

});

routes.get('/add_post',session_check,(req,res)=>{
    var username = req.session.username
    res.render('admin/add_blog.ejs',{username:username})
})

routes.post('/add_post',session_check,async(req,res)=>{
   try{
    var {post_date,post_name,post_discription,post_url}=req.body;
   var img = req.files.image;
   var newname = Date.now()+req.files.image.name.replace(/\.[^/.]+$/, '')
   
   var result = await cloudinary.uploader.upload(
    img.tempFilePath,
    {
      folder:'Portfolio',
      public_id :newname,
      resource_type:'image'
    }
   )
   await fs.promises.unlink(img.tempFilePath);
   var insert = `insert into blog (post_date,post_name,post_discription,Image,blog_link)
                values(?,?,?,?,?)`

   var inser = await query(insert,[post_date,post_name,post_discription,newname,post_url]);

   res.redirect('/admin/add_post')
   }
   catch(error){
    console.log(error)
   }
})
 

routes.get('/manage_blog',session_check,async(req,res)=>{
    var username = req.session.username
    var select = `select * from blog`
    var sel = await query(select)
        res.render('admin/manage_blog.ejs',{data:sel,username:username})
})

routes.get('/del_post/:id/:img',session_check,async(req,res)=>{
    try{
      var id = req.params.id;
    var delimg = req.params.img;

    var del = await cloudinary.uploader.destroy(
      'Portfolio/'+ delimg,
      {
        resource_type:'image'
      }

    )
    
    var delete1 = `delete from blog where Post_id=?`
    var del = await query(delete1,[id])
    res.redirect('/admin/manage_blog')
    }
    catch(error){
      console.log(error)
      res.send('Error',error)
    }
})


// ====================================================================================================================

// ====================================================================================================================

routes.get('/add_testimonial',session_check,(req,res)=>{
    var username = req.session.username
    res.render('admin/add_testimonal.ejs',{username:username})
})

routes.post('/add_client',session_check,async(req,res)=>{
    var {clint_name,client_position,client_discription}=req.body;
    var insert = `insert into testimonial(clint_name,client_position,client_discription)
                values(?,?,?)`
    var ins =  await query(insert,[clint_name,client_position,client_discription]);

    res.redirect('/admin/add_testimonial')
})

routes.get('/manage_testimonials',session_check,async(req,res)=>{
    var username = req.session.username

    // res.render('admin/managate_testimonials.ejs')
    var select = `select * from testimonial`
    var sel = await query(select);
    res.render('admin/managate_testimonials.ejs',{deta:sel,username:username})

})

routes.get('/del_testimonials/:id',session_check,async(req,res)=>{
    var id = req.params.id;
    var delete1 = `delete from testimonial where test_id=?`
    var del = await query(delete1,[id]);
    res.redirect('/admin/manage_testimonials')
})




routes.get('/setting',session_check,async(req,res)=>{
    var select = `select * from contact`
    var select2 =`select * from social`

    var sel2 = await query(select2)
    var sel = await query(select)

    res.render('admin/settings.ejs',{data:sel[0],data2:sel2[0]})
})

routes.post('/save_contact/:img',session_check,async(req,res)=>{
   
   var {email,phone,address,map,old_logo}=req.body;
   var old_logo = req.params.img;

    try{
      if(req.files && req.files.logo){
        var logo = req.files.logo;
        var logoname = Date.now()+req.files.logo.name.replace(/\.[^/.]+$/, '');
        var save_img = await cloudinary.uploader.upload(
          logo.tempFilePath,
          {
            folder:'Portfolio',
            public_id:logoname,
            resource_type:'image'
          }
        )

       var del = await cloudinary.uploader.destroy(
      'Portfolio/'+ old_logo,
      {
        resource_type:'image'
      }
    )

    }
    else{
        var logoname = old_logo;
    }

    var update = `update contact set Email=?,Phone=?,Address=?,Logo=?,Map=? where cid=1`

    var upd = await  query(update,[email,phone,address,logoname,map])

    res.redirect('/admin/setting')
    }
    catch(erro){
      console.log(erro)
      res.send('error',erro)
    }
})

routes.post('/social_save',session_check,async(req,res)=>{
        var {facebook,twitter,instagram,linkedin,github,youtube}=req.body;

        var update = `update social set facebook=?,twitter=?,instagram=?,linkedin=?,github=?,youtube=? where sid=1`
        var upda = await query(update,[facebook,twitter,instagram,linkedin,github,youtube])
        res.redirect('/admin/setting')
        
})

// ==========================================================================================

// ==========================================================================================

routes.get('/hero',session_check,async(req,res)=>{
    var select = `select * from hero`
    var sel = await query(select)
    res.render('admin/update_hero.ejs',{deta:sel[0]})
    
})

// routes.post('/save_hero/:img',async(req,res)=>{
//     var {name,Position,experience_disc}=req.body;
//     var oldimg = req.params.img;
    
//     if(req.files && req.files.Photo){
//         var newimg = req.files.Photo;
//         var newname = Date.now()+newimg.name;
//         var newpath = path.join(__dirname,'../','public',newname);
//         newimg.mv(newpath,(err)=>{})

//         var delold = path.join(__dirname,'../','public',oldimg)
//         fs.unlink(delold,(err)=>{})
//     }
//     else{

//         var newname = oldimg
//     }
//     var update = `update hero set name=?,Position=?,experience_disc=?,Photo=? where sr_No=1 `
//     var up = await query(update,[name,Position,experience_disc,newname])
//    res.redirect('/admin/hero')
//     // res.send()
// })

// =====================================================================================================
// =====================================================================================================


routes.post('/save_hero/:img', async (req, res) => {

    var { name, Position, experience_disc } = req.body;
    var oldimg = req.params.img;

    try {

        var newname = oldimg;

        // New image upload
        if (req.files && req.files.Photo) {

            var newimg = req.files.Photo;

            newname = Date.now() + '_' + newimg.name.replace(/\.[^/.]+$/, '');

            // Cloudinary upload
            var result = await cloudinary.uploader.upload(
                newimg.tempFilePath,
                {
                    folder: 'Portfolio',
                    public_id: newname,
                    resource_type: 'image'
                }
            );

            await fs.promises.unlink(newimg.tempFilePath);
            // console.log("IMAGE UPLOADED:", result.public_id);

            // Delete old image from Cloudinary
            if (oldimg) {
                await cloudinary.uploader.destroy(
                    'Portfolio/' + oldimg,
                    {
                        resource_type: 'image'
                    }
                );
            }
        }

        // Update database
        var update = `UPDATE hero 
        SET name=?, Position=?, experience_disc=?, Photo=? 
        WHERE sr_No=1`;

        await query(update, [
            name,
            Position,
            experience_disc,
            newname
        ]);

        console.log("HERO UPDATED");

        res.redirect('/admin/hero');

    } catch (error) {

        console.log("HERO UPDATE ERROR:", error);
        res.send("Hero update failed");
    }

});

    routes.get('/about',session_check,async(req,res)=>{
        var select = `select * from about`
        var sel = await query(select);

        res.render('admin/about.ejs',{deta:sel[0]})
    })

    routes.post('/save_about/:img',async(req,res)=>{
        var oldimg = req.params.img;
        var {position,expirience_dicription,name,email,location,freelance,Project_complete,happy_client,awards_won,year_of_expirence}=req.body;
        
        if(req.files && req.files.photo){
            var newimg = req.files.photo;
            var newname = Date.now()+req.files.photo.name.replace(/\.[^/.]+$/, '');
            const result = await cloudinary.uploader.upload(
                        req.files.photo.tempFilePath,
                        {
                            folder: 'Portfolio',
                            public_id: newname,
                            resource_type: 'image'

                        }
                    );
                await fs.promises.unlink(req.files.photo.tempFilePath);
            var cloudinary_delete = await cloudinary.uploader.destroy(
            'Portfolio/' + oldimg,
            {
                resource_type: 'image'
            }
        );
        }
        else{
           var newname = oldimg
        }
        var update =`update about set position=?,expirience_dicription=?,name=?,email=?,location=?,freelance=?,Project_complete=?,happy_client=?,Awards_won=?,year_of_expirence=?,Image=? where sid=1`
        var upd = await query(update,[position,expirience_dicription,name,email,location,freelance,Project_complete,happy_client,awards_won,year_of_expirence,newname]);

        res.redirect('/admin/about')
   
    })  

// ======================================================================================================

    routes.get('/pending_enq',session_check,async(req,res)=>{
        var select = `select * from contact_save where status='pending'`
        var sel = await query(select);
        res.render('admin/pending_enq.ejs',{penditreq:sel})
    })
    routes.get('/confirm_request/:id',session_check,async(req,res)=>{
        var id = req.params.id;
        var update = `update contact_save set status='Confirm' where cid=?`
        var upda = await query(update,[id])
        res.redirect('/admin/pending_enq')
    })

    routes.get('/confirm_enq',session_check,async(req,res)=>{
        var select = `select * from contact_save where status='Confirm'`
        var sel = await query(select)
        res.render('admin/confirm_enq.ejs',{confirm1:sel})
    })

    routes.get('/reject_req/:id',session_check,async(req,res)=>{
        var id = req.params.id;
        var update = `update contact_save set status='Reject' where cid=?`
        var upd =  await query(update,[id])
        res.redirect('/admin/pending_enq')
    })

    routes.get('/reject_req',session_check,async(req,res)=>{
        var select = `select * from contact_save where status='Reject'`
        var sel = await query(select)
        res.render('admin/reject_req.ejs',{reject:sel})
    })

    routes.get("/update_profile",session_check,async(req,res)=>{
        var id = req.session.lid
        var about = 'select * from about where sid = 1 '
        var email_and_password = 'select * from login where lid = ?'

        var email_pass = await query(email_and_password,[id])
        var ab = await query(about)
        // console.log(email_pass)
        res.render('admin/update_profile.ejs',{photo:ab[0],email_pass:email_pass[0]})
    })
    
    
routes.post('/update_login_details', async (req, res) => {

    try {

        const { updated_email, updated_password } = req.body;

        // CHECK ADMIN SESSION
        if (!req.session.lid) {
            return res.redirect('/admin/login');
        }

        // USE SESSION ID, NOT FORM RECORD ID
        const record_id = req.session.lid;

        // GET OLD EMAIL
        const oldData = await query(
            'SELECT username FROM login WHERE lid = ?',
            [record_id]
        );

        if (!oldData.length) {
            return res.redirect('/admin/update_profile');
        }

        const old_email = oldData[0].username;

        // UPDATE LOGIN DETAILS
        const updateQuery = `
            UPDATE login
            SET username = ?, password = ?
            WHERE lid = ?
        `;

        let hashpassword = await bcrypt.hash(updated_password,10)

        await query(updateQuery, [
            updated_email,
            hashpassword,
            record_id
        ]);

        // SEND SECURITY EMAIL
        const response = await fetch(
            'https://api.brevo.com/v3/smtp/email',
            {
                method: 'POST',

                headers: {
                    'accept': 'application/json',
                    'api-key': process.env.BREVO_API_KEY,
                    'content-type': 'application/json'
                },

                body: JSON.stringify({

                    sender: {
                        name: 'Pradip Shankar Dongare',
                        email: 'mylaptopdell1212@gmail.com'
                    },

                    to: [
                        {
                            email: 'pradipshankardongare@gmail.com'
                        }
                    ],

                    subject: 'Admin Account Update Notification',

                    htmlContent: `
                        <!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
</head>
<body>
    <div style="background:#f1f5f9;padding:30px;font-family:Arial;">
        <div style="max-width:600px;margin:auto;background:white;padding:25px;border-radius:15px;">

            <div style="background:#111827;padding:25px;text-align:center;">
                <h1 style="color:white;">🔐 Admin Account Update</h1>
                <p style="color:#c7d2fe;">Pradip Dongare Portfolio</p>
            </div>

            <div style="padding:20px;">

                <h2 style="color:#0f172a;">Account Details Updated!</h2>

                <p style="color:#64748b;">
                    Your administrator account details have been successfully updated.
                </p>

                <div style="background:#ecfdf5;padding:20px;border-radius:10px;">
                    <h3 style="color:#065f46;">✓ Update Successful</h3>
                </div>

                <p><b>Previous Email:</b> ${old_email}</p>
                <p><b>New Email:</b> ${updated_email}</p>
                <p><b>Password:</b>  Changed Successfully🔑 ${updated_password}</p>

                <p><b>Date:</b> ${new Date().toLocaleDateString('en-IN')}</p>

                <p><b>Time:</b> ${new Date().toLocaleTimeString('en-IN', {
                    timeZone: 'Asia/Kolkata'
                })}</p>

                <hr>

                <p style="color:#9a3412;">
                    🛡️ If you did not make these changes, secure your administrator account immediately.
                </p>

                <h3>
                    Regards,<br>
                    Pradip Dongare 🙏🏻<br>
                    Portfolio Security System ❤️
                </h3>

            </div>

            <div style="background:#f8fafc;padding:20px;text-align:center;">
                © ${new Date().getFullYear()} Pradip Dongare Portfolio
            </div>

        </div>
    </div>
</body>
</html>
                    `
                })
            }
        );

        const result = await response.text();

        if (response.ok) {

            console.log('Credential Update Alert Sent:', result);

        } else {

            console.log('Brevo Email Error:', response.status, result);

        }

        return res.redirect('/admin/update_profile');

    } catch (error) {

        console.log('Update Login Details Error:', error);

        return res.redirect('/admin/update_profile');

    }

});


module.exports=routes


